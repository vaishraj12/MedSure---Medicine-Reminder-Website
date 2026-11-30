import { Router } from 'express';
import { pool } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { formatDose, validateDose } from '../doses.js';

const router = Router();
router.use(requireAuth);

const FREQUENCIES = ['daily', 'every_other_day', 'weekly', 'every_2_weeks'];
const NAME_RE = /^[\p{L}\p{N}][\p{L}\p{M}\p{N} ()+.,'&/-]{0,99}$/u;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

const isRealDate = (s) => {
  if (!DATE_RE.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
};

// Database row (snake_case) -> JSON for the frontend (camelCase)
const toJson = (r) => ({
  id: r.id,
  name: r.name,
  doseAmount: Number(r.dose_amount), // DECIMAL arrives as a string
  doseUnit: r.dose_unit,
  dosage: formatDose(r.dose_amount, r.dose_unit),
  frequency: r.frequency,
  startDate: r.start_date,
  alertTime: r.alert_time.slice(0, 5),
  createdAt: r.created_at,
});

// Checks and cleans ONE medicine from the request. Returns { value } or { error }.
// The browser's checks are only a convenience: this is the real gate.
function clean(body) {
  const b = body && typeof body === 'object' ? body : {};

  const name = typeof b.name === 'string' ? b.name.trim().replace(/\s+/g, ' ') : '';
  if (!NAME_RE.test(name)) {
    return { error: "Medicine name must be 1 to 100 characters: letters, numbers, spaces and - ( ) + . , ' & /" };
  }

  const amount =
    typeof b.doseAmount === 'number'
      ? b.doseAmount
      : typeof b.doseAmount === 'string' && /^\d+(\.\d{1,2})?$/.test(b.doseAmount.trim())
        ? Number(b.doseAmount)
        : NaN;
  const doseError = validateDose(amount, b.doseUnit);
  if (doseError) return { error: doseError };

  if (!FREQUENCIES.includes(b.frequency)) {
    return { error: 'Frequency must be daily, every_other_day, weekly or every_2_weeks.' };
  }
  if (typeof b.startDate !== 'string' || !isRealDate(b.startDate) || b.startDate < '2000-01-01' || b.startDate > '2100-12-31') {
    return { error: 'Start date must be a real date between 2000 and 2100.' };
  }
  if (typeof b.alertTime !== 'string' || !TIME_RE.test(b.alertTime)) {
    return { error: 'Alert time must look like 08:30.' };
  }

  return {
    value: {
      name,
      doseAmount: amount,
      doseUnit: b.doseUnit,
      frequency: b.frequency,
      startDate: b.startDate,
      alertTime: b.alertTime,
    },
  };
}

// Maps database errors to clear messages (the database is the last line of defence)
function fail(res, err) {
  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ error: 'You already have this medicine at that time.' });
  }
  if (err.code === 'ER_CHECK_CONSTRAINT_VIOLATED') {
    return res.status(400).json({ error: 'One of the values is not allowed. Please check the details.' });
  }
  console.error(err);
  res.status(500).json({ error: 'Server error' });
}

const INSERT_SQL = `INSERT INTO medicines (user_id, name, dose_amount, dose_unit, frequency, start_date, alert_time)
                    VALUES (?, ?, ?, ?, ?, ?, ?)`;
const insertParams = (userId, v) => [userId, v.name, v.doseAmount, v.doseUnit, v.frequency, v.startDate, v.alertTime];

// READ all of this user's medicines
router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM medicines WHERE user_id = ? ORDER BY alert_time', [req.userId]);
    res.json({ medicines: rows.map(toJson) });
  } catch (err) {
    fail(res, err);
  }
});

// CREATE one
router.post('/', async (req, res) => {
  const { value, error } = clean(req.body);
  if (error) return res.status(400).json({ error });
  try {
    const [result] = await pool.query(INSERT_SQL, insertParams(req.userId, value));
    const [rows] = await pool.query('SELECT * FROM medicines WHERE id = ?', [result.insertId]);
    res.status(201).json({ medicine: toJson(rows[0]) });
  } catch (err) {
    fail(res, err);
  }
});

// CREATE many at once: all of them are saved, or none
router.post('/bulk', async (req, res) => {
  const items = req.body?.medicines;
  if (!Array.isArray(items) || items.length < 1 || items.length > 20) {
    return res.status(400).json({ error: 'Send between 1 and 20 medicines.' });
  }

  const cleaned = [];
  const seen = new Set();
  for (let i = 0; i < items.length; i++) {
    const { value, error } = clean(items[i]);
    if (error) return res.status(400).json({ error: `Medicine ${i + 1}: ${error}` });
    const key = `${value.name.toLowerCase()}|${value.alertTime}`;
    if (seen.has(key)) return res.status(400).json({ error: `Medicine ${i + 1}: this name and time appear twice in your list.` });
    seen.add(key);
    cleaned.push(value);
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const ids = [];
    for (const v of cleaned) {
      const [result] = await conn.query(INSERT_SQL, insertParams(req.userId, v));
      ids.push(result.insertId);
    }
    await conn.commit();
    const [rows] = await pool.query('SELECT * FROM medicines WHERE id IN (?) AND user_id = ? ORDER BY id', [ids, req.userId]);
    res.status(201).json({ medicines: rows.map(toJson) });
  } catch (err) {
    await conn.rollback();
    fail(res, err);
  } finally {
    conn.release();
  }
});

// UPDATE
router.put('/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid id' });
  const { value: v, error } = clean(req.body);
  if (error) return res.status(400).json({ error });
  try {
    // "AND user_id = ?" means you can only change YOUR OWN medicines
    await pool.query(
      `UPDATE medicines
       SET name = ?, dose_amount = ?, dose_unit = ?, frequency = ?, start_date = ?, alert_time = ?
       WHERE id = ? AND user_id = ?`,
      [v.name, v.doseAmount, v.doseUnit, v.frequency, v.startDate, v.alertTime, id, req.userId]
    );
    const [rows] = await pool.query('SELECT * FROM medicines WHERE id = ? AND user_id = ?', [id, req.userId]);
    if (!rows[0]) return res.status(404).json({ error: 'Medicine not found' });
    res.json({ medicine: toJson(rows[0]) });
  } catch (err) {
    fail(res, err);
  }
});

// DELETE
router.delete('/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid id' });
  try {
    const [result] = await pool.query('DELETE FROM medicines WHERE id = ? AND user_id = ?', [id, req.userId]);
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Medicine not found' });
    res.json({ success: true });
  } catch (err) {
    fail(res, err);
  }
});

export default router;
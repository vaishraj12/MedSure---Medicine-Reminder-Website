import { Router } from 'express';
import { pool } from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

const STATUSES = ['taken', 'skipped'];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const toJson = (r) => ({
  id: r.id,
  medicineId: r.medicine_id,
  scheduledDate: r.scheduled_date,
  status: r.status,
  loggedAt: r.logged_at,
});

// READ every log belonging to this user's medicines (JOIN links the two tables)
router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT dl.* FROM dose_logs dl
       JOIN medicines m ON m.id = dl.medicine_id
       WHERE m.user_id = ?
       ORDER BY dl.scheduled_date DESC`,
      [req.userId]
    );
    res.json({ logs: rows.map(toJson) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Mark a dose as taken/skipped. Doing it again for the same day UPDATES it.
router.post('/', async (req, res) => {
  const { medicineId, status, date } = req.body;
  const id = Number(medicineId);
  if (!Number.isInteger(id) || !STATUSES.includes(status) || !DATE_RE.test(date)) {
    return res.status(400).json({ error: 'medicineId, status and date are required' });
  }
  try {
    // Make sure this medicine belongs to the logged-in user
    const [own] = await pool.query(
      'SELECT id FROM medicines WHERE id = ? AND user_id = ?',
      [id, req.userId]
    );
    if (!own[0]) return res.status(404).json({ error: 'Medicine not found' });

    // Uses the UNIQUE (medicine_id, scheduled_date) key from our table design
    await pool.query(
      `INSERT INTO dose_logs (medicine_id, scheduled_date, status)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE status = VALUES(status), logged_at = CURRENT_TIMESTAMP`,
      [id, date, status]
    );
    const [rows] = await pool.query(
      'SELECT * FROM dose_logs WHERE medicine_id = ? AND scheduled_date = ?',
      [id, date]
    );
    res.status(201).json({ log: toJson(rows[0]) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
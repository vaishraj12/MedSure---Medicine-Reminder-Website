import { pool } from '../db.js';
import { isDue, addDays } from '../schedule.js';
import { formatDose } from '../doses.js';
import { FREQ, fmt12 } from './replies.js';

export async function getMedicines(userId) {
  const [rows] = await pool.query('SELECT * FROM medicines WHERE user_id = ? ORDER BY alert_time', [userId]);
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    doseAmount: Number(r.dose_amount),
    doseUnit: r.dose_unit,
    dosage: formatDose(r.dose_amount, r.dose_unit), // e.g. "2 tablets", "500 mg"
    frequency: r.frequency,
    start_date: r.start_date,
    time: r.alert_time.slice(0, 5),
  }));
}

export async function getLogs(userId, from, to) {
  const [rows] = await pool.query(
    `SELECT dl.medicine_id, dl.scheduled_date, dl.status
     FROM dose_logs dl
     JOIN medicines m ON m.id = dl.medicine_id
     WHERE m.user_id = ? AND dl.scheduled_date BETWEEN ? AND ?`,
    [userId, from, to]
  );
  return rows;
}

// Doses for one day, each with a status:
// taken | skipped | overdue | upcoming (today)  /  missed (past)  /  scheduled (future)
export async function scheduleFor(userId, date, ctx) {
  const meds = await getMedicines(userId);
  const logs = await getLogs(userId, date, date);
  return meds
    .filter((m) => isDue(m, date))
    .map((m) => {
      const log = logs.find((l) => l.medicine_id === m.id);
      let status;
      if (log) status = log.status;
      else if (date > ctx.date) status = 'scheduled';
      else if (date < ctx.date) status = 'missed';
      else status = m.time < ctx.time ? 'overdue' : 'upcoming';
      return { id: m.id, name: m.name, dosage: m.dosage, time: m.time, status };
    });
}

export async function adherence(userId, days, ctx) {
  const from = addDays(ctx.date, -(days - 1));
  const meds = await getMedicines(userId);
  const logs = await getLogs(userId, from, ctx.date);
  const statusByDose = new Map(logs.map((l) => [`${l.medicine_id}|${l.scheduled_date}`, l.status]));
  const perMedicine = new Map(meds.map((m) => [m.id, { name: m.name, taken: 0, skipped: 0, missed: 0 }]));
  let pendingToday = 0;

  for (let i = 0; i < days; i++) {
    const day = addDays(from, i);
    for (const m of meds) {
      if (!isDue(m, day)) continue;
      const status = statusByDose.get(`${m.id}|${day}`);
      const row = perMedicine.get(m.id);
      if (status === 'taken') row.taken += 1;
      else if (status === 'skipped') row.skipped += 1;
      else if (day < ctx.date) row.missed += 1;
      else pendingToday += 1;
    }
  }

  const rows = [...perMedicine.values()].filter((r) => r.taken + r.skipped + r.missed > 0);
  const taken = rows.reduce((s, r) => s + r.taken, 0);
  const skipped = rows.reduce((s, r) => s + r.skipped, 0);
  const missed = rows.reduce((s, r) => s + r.missed, 0);
  const counted = taken + skipped + missed;
  return {
    periodDays: days,
    taken,
    skipped,
    missed,
    pendingToday,
    adherencePercent: counted ? Math.round((taken / counted) * 100) : null,
    perMedicine: rows,
  };
}

// Callers must already have checked that the medicine belongs to the user
export async function setDose(medicineId, date, status) {
  await pool.query(
    `INSERT INTO dose_logs (medicine_id, scheduled_date, status)
     VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE status = VALUES(status), logged_at = CURRENT_TIMESTAMP`,
    [medicineId, date, status]
  );
}

// A short text summary of the user's current data, given to the AI so it answers from facts
export async function snapshot(userId, ctx) {
  const meds = await getMedicines(userId);
  if (meds.length === 0) return 'The user has not added any medicines yet.';

  const today = await scheduleFor(userId, ctx.date, ctx);
  const tomorrow = await scheduleFor(userId, addDays(ctx.date, 1), ctx);
  const week = await adherence(userId, 7, ctx);
  const line = (d) => `- ${fmt12(d.time)} ${d.name} (${d.dosage}): ${d.status}`;
  const block = (doses) => (doses.length ? doses.map(line).join('\n') : '- nothing scheduled');

  return [
    `Medicines: ${meds.map((m) => `${m.name} ${m.dosage}, ${FREQ[m.frequency]} at ${fmt12(m.time)}`).join('; ')}`,
    `Today:\n${block(today)}`,
    `Tomorrow:\n${block(tomorrow)}`,
    `Last 7 days: ${week.taken} taken, ${week.skipped} skipped, ${week.missed} missed.`,
  ].join('\n');
}
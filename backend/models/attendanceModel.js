const db = require('../config/db');

/**
 * Upsert attendance for a student/subject/event.
 * Must be called within a transaction (pass client).
 */
async function upsert({ student_id, subject_id, event_id, attendance_percentage }, client) {
  const q = client || db;
  await q.query(
    `INSERT INTO attendance (student_id, subject_id, event_id, attendance_percentage)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (student_id, subject_id, event_id) DO UPDATE
       SET attendance_percentage = EXCLUDED.attendance_percentage,
           updated_at = CURRENT_TIMESTAMP`,
    [student_id, subject_id, event_id, attendance_percentage]
  );
}

async function countByEvent(event_id) {
  const r = await db.query(
    'SELECT COUNT(*) AS cnt FROM attendance WHERE event_id = $1', [event_id]
  );
  return parseInt(r.rows[0].cnt, 10);
}

async function getForRegistration(registration_id) {
  // Join via registration_subjects to get only the student's registered subjects
  const r = await db.query(
    `SELECT a.subject_id, a.attendance_percentage,
            s.subject_name, s.subject_code
     FROM registration_subjects rs
     JOIN subjects s ON rs.subject_id = s.subject_id
     LEFT JOIN attendance a
       ON a.subject_id = rs.subject_id
       AND a.student_id = (
         SELECT student_id FROM registrations WHERE registration_id = rs.registration_id
       )
       AND a.event_id = (
         SELECT event_id FROM registrations WHERE registration_id = rs.registration_id
       )
     WHERE rs.registration_id = $1`,
    [registration_id]
  );
  return r.rows;
}

module.exports = { upsert, countByEvent, getForRegistration };

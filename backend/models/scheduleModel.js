const db = require('../config/db');

async function create({ event_id, subject_id, exam_date, start_time, end_time, session, is_honors }) {
  const r = await db.query(
    `INSERT INTO exam_schedule (event_id, subject_id, exam_date, start_time, end_time, session, is_honors)
     VALUES ($1,$2,$3,$4,$5,$6,$7)
     ON CONFLICT (event_id, subject_id) DO UPDATE
       SET exam_date = EXCLUDED.exam_date,
           start_time = EXCLUDED.start_time,
           end_time = EXCLUDED.end_time,
           session = EXCLUDED.session,
           is_honors = EXCLUDED.is_honors
     RETURNING *`,
    [event_id, subject_id, exam_date, start_time, end_time, session, is_honors || false]
  );
  return r.rows[0];
}

async function update(schedule_id, fields) {
  const { exam_date, start_time, end_time, session, is_honors } = fields;
  const r = await db.query(
    `UPDATE exam_schedule
     SET exam_date = $1, start_time = $2, end_time = $3, session = $4, is_honors = $5
     WHERE schedule_id = $6 RETURNING *`,
    [exam_date, start_time, end_time, session, is_honors, schedule_id]
  );
  return r.rows[0] || null;
}

async function listByEvent(event_id) {
  const r = await db.query(
    `SELECT es.*, s.subject_code, s.subject_name
     FROM exam_schedule es
     JOIN subjects s ON es.subject_id = s.subject_id
     WHERE es.event_id = $1
     ORDER BY es.exam_date, es.start_time`,
    [event_id]
  );
  return r.rows;
}

async function countByEvent(event_id) {
  const r = await db.query(
    'SELECT COUNT(*) AS cnt FROM exam_schedule WHERE event_id = $1', [event_id]
  );
  return parseInt(r.rows[0].cnt, 10);
}

/**
 * Clone schedule from source event to target event.
 * Matches subjects by subject_code within target program.
 */
async function cloneSchedule(source_event_id, target_event_id, target_program_code) {
  await db.query(
    `INSERT INTO exam_schedule (event_id, subject_id, exam_date, start_time, end_time, session, is_honors)
     SELECT $2, tgt.subject_id, src.exam_date, src.start_time, src.end_time, src.session, src.is_honors
     FROM exam_schedule src
     JOIN subjects src_s ON src.subject_id = src_s.subject_id
     JOIN subjects tgt   ON src_s.subject_code = tgt.subject_code
                        AND tgt.program_code = $3
     WHERE src.event_id = $1
     ON CONFLICT (event_id, subject_id) DO NOTHING`,
    [source_event_id, target_event_id, target_program_code]
  );
}

/**
 * Schedule for a specific registration (honours conditional).
 */
async function scheduleForRegistration(event_id, registration_id) {
  const r = await db.query(
    `SELECT es.schedule_id, s.subject_code, s.subject_name, s.credits,
            es.exam_date, es.start_time, es.end_time, es.session, es.is_honors
     FROM exam_schedule es
     JOIN subjects s ON es.subject_id = s.subject_id
     WHERE es.event_id = $1
       AND (
         es.is_honors = FALSE
         OR es.subject_id IN (
           SELECT subject_id FROM registration_subjects WHERE registration_id = $2
         )
       )
     ORDER BY es.exam_date, es.start_time`,
    [event_id, registration_id]
  );
  return r.rows;
}

module.exports = { create, update, listByEvent, countByEvent, cloneSchedule, scheduleForRegistration };

const db = require('../config/db');

async function create({ student_id, event_id, fee_paid }) {
  const r = await db.query(
    `INSERT INTO registrations (student_id, event_id, payment_status, fee_paid)
     VALUES ($1, $2, 'INITIATED', $3)
     ON CONFLICT (student_id, event_id) DO NOTHING
     RETURNING *`,
    [student_id, event_id, fee_paid]
  );
  return r.rows[0] || null;
}

async function findByStudentAndEvent(student_id, event_id) {
  const r = await db.query(
    `SELECT * FROM registrations WHERE student_id = $1 AND event_id = $2`,
    [student_id, event_id]
  );
  return r.rows[0] || null;
}

async function findById(registration_id) {
  const r = await db.query(
    `SELECT r.*, s.name AS student_name, s.reg_no,
            s.program_code, s.semester,
            e.academic_year, e.event_type, e.base_fee, e.late_fee,
            e.registration_end, e.late_fee_end, e.event_id
     FROM registrations r
     JOIN students s ON r.student_id = s.student_id
     JOIN exam_events e ON r.event_id = e.event_id
     WHERE r.registration_id = $1`,
    [registration_id]
  );
  return r.rows[0] || null;
}

async function setOrderId(registration_id, payment_order_id) {
  await db.query(
    `UPDATE registrations SET payment_order_id = $1, updated_at = CURRENT_TIMESTAMP
     WHERE registration_id = $2`,
    [payment_order_id, registration_id]
  );
}

async function confirmPayment(registration_id, payment_reference, fee_paid, client) {
  const q = client || require('../config/db');
  await q.query(
    `UPDATE registrations
     SET payment_status = 'CONFIRMED', payment_reference = $1, fee_paid = $2,
         updated_at = CURRENT_TIMESTAMP
     WHERE registration_id = $3`,
    [payment_reference, fee_paid, registration_id]
  );
}

async function failPayment(registration_id) {
  await db.query(
    `UPDATE registrations
     SET payment_status = 'FAILED', updated_at = CURRENT_TIMESTAMP
     WHERE registration_id = $1`,
    [registration_id]
  );
}

async function resetToInitiated(registration_id, fee_paid) {
  await db.query(
    `UPDATE registrations
     SET payment_status = 'INITIATED', fee_paid = $1, updated_at = CURRENT_TIMESTAMP
     WHERE registration_id = $2`,
    [fee_paid, registration_id]
  );
}

async function listConfirmedByStudent(student_id) {
  const r = await db.query(
    `SELECT r.registration_id, r.event_id, r.fee_paid, r.payment_reference,
            r.registration_date, r.is_grace,
            e.academic_year, e.event_type, e.exam_start, e.exam_end,
            p.degree_type, p.branch_name, e.program_code, e.semester
     FROM registrations r
     JOIN exam_events e ON r.event_id = e.event_id
     JOIN programs p ON e.program_code = p.program_code
     WHERE r.student_id = $1 AND r.payment_status = 'CONFIRMED'
     ORDER BY r.registration_date DESC`,
    [student_id]
  );
  return r.rows;
}

async function listByEvent(event_id) {
  const r = await db.query(
    `SELECT r.*, s.name AS student_name, s.reg_no
     FROM registrations r
     JOIN students s ON r.student_id = s.student_id
     WHERE r.event_id = $1
     ORDER BY s.reg_no`,
    [event_id]
  );
  return r.rows;
}

async function countByEvent(event_id) {
  const r = await db.query(
    `SELECT
       COUNT(*) FILTER (WHERE payment_status = 'CONFIRMED') AS confirmed,
       COUNT(*) FILTER (WHERE payment_status = 'INITIATED') AS initiated,
       COUNT(*) FILTER (WHERE payment_status = 'FAILED')    AS failed
     FROM registrations WHERE event_id = $1`,
    [event_id]
  );
  return r.rows[0];
}

async function createManual({ student_id, event_id, fee_paid }) {
  const r = await db.query(
    `INSERT INTO registrations (student_id, event_id, payment_status, fee_paid, is_grace)
     VALUES ($1, $2, 'INITIATED', $3, TRUE)
     ON CONFLICT (student_id, event_id) DO NOTHING RETURNING *`,
    [student_id, event_id, fee_paid]
  );
  return r.rows[0] || null;
}

module.exports = {
  create, findByStudentAndEvent, findById, setOrderId,
  confirmPayment, failPayment, resetToInitiated,
  listConfirmedByStudent, listByEvent, countByEvent, createManual,
};

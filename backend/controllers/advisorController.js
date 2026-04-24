const db = require('../config/db');
const subjectModel = require('../models/subjectModel');
const studentModel = require('../models/studentModel');
const attendanceModel = require('../models/attendanceModel');
const { parseAttendanceFile } = require('../services/excelParser');

/**
 * Step 1 — Preview attendance file. No DB writes.
 * POST /api/v1/advisor/upload-attendance/preview
 */
async function previewAttendance(req, res) {
  const { user_id } = req.user;
  if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
  if (!req.body.event_id) return res.status(400).json({ message: 'event_id is required' });

  const event_id = parseInt(req.body.event_id, 10);

  try {
    // Fetch advisor's scope
    const advisorResult = await db.query(
      'SELECT program_code, semester FROM users WHERE user_id=$1', [user_id]
    );
    if (advisorResult.rows.length === 0) return res.status(401).json({ message: 'Advisor not found' });
    const advisor = advisorResult.rows[0];

    // Scope check
    const eventResult = await db.query('SELECT * FROM exam_events WHERE event_id=$1', [event_id]);
    if (eventResult.rows.length === 0) return res.status(404).json({ message: 'Event not found' });
    const event = eventResult.rows[0];

    if (event.program_code !== advisor.program_code || event.semester !== advisor.semester) {
      return res.status(403).json({ message: 'This event does not belong to your assigned program/semester' });
    }

    // Get known subjects for this program/semester
    const subjects = await subjectModel.findByProgramSemester(advisor.program_code, advisor.semester);

    let parsed;
    try {
      parsed = parseAttendanceFile(req.file.buffer, subjects);
    } catch (err) {
      return res.status(400).json({ message: err.message });
    }

    const { recognisedSubjects, ignoredColumns, dataRows } = parsed;

    // Check each reg_no against DB
    const unknownRegNos = [];
    for (const row of dataRows) {
      const student = await studentModel.findByRegNo(row.reg_no);
      if (!student) unknownRegNos.push(row.reg_no);
    }

    const preview = dataRows.slice(0, 5).map(row => ({
      reg_no: row.reg_no,
      values: row.values,
    }));

    return res.json({
      totalRows: dataRows.length,
      recognisedSubjects: recognisedSubjects.map(s => s.short_code || s.subject_code),
      ignoredColumns,
      unknownRegNos,
      preview,
    });
  } catch (err) {
    console.error('[ADVISOR] previewAttendance error:', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

/**
 * Step 2 — Confirm attendance upload. Commits to DB in a single transaction.
 * POST /api/v1/advisor/upload-attendance/confirm
 */
async function confirmAttendance(req, res) {
  const { user_id } = req.user;
  if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
  if (!req.body.event_id) return res.status(400).json({ message: 'event_id is required' });

  const event_id = parseInt(req.body.event_id, 10);

  try {
    const advisorResult = await db.query(
      'SELECT program_code, semester FROM users WHERE user_id=$1', [user_id]
    );
    if (advisorResult.rows.length === 0) return res.status(401).json({ message: 'Advisor not found' });
    const advisor = advisorResult.rows[0];

    const eventResult = await db.query('SELECT * FROM exam_events WHERE event_id=$1', [event_id]);
    if (eventResult.rows.length === 0) return res.status(404).json({ message: 'Event not found' });
    const event = eventResult.rows[0];

    if (event.program_code !== advisor.program_code || event.semester !== advisor.semester) {
      return res.status(403).json({ message: 'This event does not belong to your assigned program/semester' });
    }

    const subjects = await subjectModel.findByProgramSemester(advisor.program_code, advisor.semester);

    let parsed;
    try {
      parsed = parseAttendanceFile(req.file.buffer, subjects);
    } catch (err) {
      return res.status(400).json({ message: err.message });
    }

    const { dataRows } = parsed;

    let saved = 0, skipped = 0;
    const skippedDetails = [];

    const client = await db.connect();
    try {
      await client.query('BEGIN');

      for (const row of dataRows) {
        const student = await studentModel.findByRegNo(row.reg_no);
        if (!student) {
          skipped++;
          skippedDetails.push({ reg_no: row.reg_no, reason: 'Student not found' });
          continue;
        }

        for (const [subject_id_str, attendance_percentage] of Object.entries(row.values)) {
          const subject_id = parseInt(subject_id_str, 10);
          if (attendance_percentage > 100) {
            skippedDetails.push({ reg_no: row.reg_no, subject_id, reason: 'Attendance > 100' });
            skipped++;
            continue;
          }
          await attendanceModel.upsert(
            { student_id: student.student_id, subject_id, event_id, attendance_percentage },
            client
          );
          saved++;
        }
      }

      await client.query('COMMIT');
      return res.json({ message: 'Attendance upload confirmed', saved, skipped, skippedDetails });
    } catch (err) {
      await client.query('ROLLBACK');
      console.error('[ADVISOR] confirmAttendance TX error:', err);
      return res.status(500).json({ message: 'Upload failed — all changes rolled back' });
    } finally {
      client.release();
    }
  } catch (err) {
    console.error('[ADVISOR] confirmAttendance error:', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

/**
 * GET /api/v1/advisor/students?event_id=
 * Returns students for advisor's assigned program/semester.
 */
async function listStudents(req, res) {
  const { user_id } = req.user;
  const { event_id } = req.query;

  try {
    const advisorResult = await db.query(
      'SELECT program_code, semester FROM users WHERE user_id=$1', [user_id]
    );
    if (advisorResult.rows.length === 0) return res.status(401).json({ message: 'Advisor not found' });
    const advisor = advisorResult.rows[0];

    if (event_id) {
      const eventResult = await db.query('SELECT * FROM exam_events WHERE event_id=$1', [event_id]);
      if (eventResult.rows.length === 0) return res.status(404).json({ message: 'Event not found' });
      const event = eventResult.rows[0];
      if (event.program_code !== advisor.program_code || event.semester !== advisor.semester) {
        return res.status(403).json({ message: 'This event does not belong to your assigned program/semester' });
      }
    }

    const studentsResult = await db.query(
      `SELECT student_id, reg_no, name, email, status
       FROM students
       WHERE program_code=$1 AND semester=$2
       ORDER BY reg_no`,
      [advisor.program_code, advisor.semester]
    );

    return res.json({ students: studentsResult.rows });
  } catch (err) {
    console.error('[ADVISOR] listStudents error:', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

async function listEvents(req, res) {
  const { user_id } = req.user;

  try {
    const advisorResult = await db.query(
      'SELECT program_code, semester FROM users WHERE user_id=$1',
      [user_id]
    );
    if (advisorResult.rows.length === 0) return res.status(401).json({ message: 'Advisor not found' });

    const advisor = advisorResult.rows[0];
    const eventResult = await db.query(
      `SELECT *
       FROM exam_events
       WHERE program_code = $1 AND semester = $2
       ORDER BY academic_year DESC, exam_start DESC`,
      [advisor.program_code, advisor.semester]
    );

    return res.json({ events: eventResult.rows });
  } catch (err) {
    console.error('[ADVISOR] listEvents error:', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

module.exports = { previewAttendance, confirmAttendance, listStudents, listEvents };

const bcrypt = require('bcrypt');
const db = require('../config/db');
const programModel = require('../models/programModel');
const userModel = require('../models/userModel');
const studentModel = require('../models/studentModel');
const subjectModel = require('../models/subjectModel');
const examEventModel = require('../models/examEventModel');
const registrationModel = require('../models/registrationModel');
const registrationSubjectModel = require('../models/registrationSubjectModel');
const attendanceModel = require('../models/attendanceModel');
const scheduleModel = require('../models/scheduleModel');
const { parseStudentFile, parseSubjectFile, parseAdvisorFile } = require('../services/excelParser');
const { generateCSVReport, generatePDFReport } = require('../services/reportService');
const { validateEventDates, sanitiseString } = require('../utils/validators');

// ── Programs ──────────────────────────────────────────────────────────────

async function createProgram(req, res) {
  const { program_code, degree_type, branch_name } = req.body;
  if (!program_code || !degree_type || !branch_name) {
    return res.status(400).json({ message: 'program_code, degree_type, and branch_name are required' });
  }
  try {
    const prog = await programModel.create({
      program_code: sanitiseString(program_code).toUpperCase(),
      degree_type: sanitiseString(degree_type),
      branch_name: sanitiseString(branch_name),
    });
    if (!prog) return res.status(409).json({ message: 'Program already exists' });
    return res.status(201).json({ message: 'Program created', program: prog });
  } catch (err) {
    console.error('[ADMIN] createProgram error:', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

async function listPrograms(req, res) {
  try {
    const programs = await programModel.listAll();
    return res.json({ programs });
  } catch (err) {
    return res.status(500).json({ message: 'Internal server error' });
  }
}

// ── Student Upload ─────────────────────────────────────────────────────────

async function uploadStudents(req, res) {
  if (!req.file) return res.status(400).json({ message: 'No file uploaded' });

  let parsed;
  try {
    parsed = parseStudentFile(req.file.buffer);
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }

  const rounds = Number(process.env.BCRYPT_ROUNDS || 10);
  const BCRYPT_ROUNDS = rounds;
  let inserted = 0, updated = 0;
  const skipped = [...parsed.skipped];
  const imported_credentials = [];

  const client = await db.connect();
  try {
    await client.query('BEGIN');

    for (const row of parsed.rows) {
      // Verify program exists
      const prog = await client.query('SELECT 1 FROM programs WHERE program_code=$1', [row.program_code]);
      if (prog.rows.length === 0) {
        skipped.push({ reg_no: row.reg_no, reason: `Unknown program_code: ${row.program_code}` });
        continue;
      }

      // Check if student already exists to decide insert vs update
      const existing = await client.query('SELECT student_id FROM students WHERE reg_no=$1', [row.reg_no]);
      const isNew = existing.rows.length === 0;

      let password_hash = 'UNCHANGED';
      if (isNew) {
        const temp_password = Math.random().toString(36).slice(2, 8);
        password_hash = await bcrypt.hash(temp_password, BCRYPT_ROUNDS);
        imported_credentials.push({ identifier: row.reg_no, temp_password });
      }

      if (isNew) {
        await client.query(
          `INSERT INTO students (reg_no, name, email, program_code, semester, status, password_hash)
           VALUES ($1,$2,$3,$4,$5,$6,$7)`,
          [row.reg_no, row.name, row.email, row.program_code, row.semester, row.status, password_hash]
        );
        inserted++;
      } else {
        await client.query(
          `UPDATE students SET name=$1, email=$2, program_code=$3, semester=$4, status=$5, updated_at=CURRENT_TIMESTAMP
           WHERE reg_no=$6`,
          [row.name, row.email, row.program_code, row.semester, row.status, row.reg_no]
        );
        updated++;
      }
    }

    await client.query('COMMIT');
    return res.json({ message: 'Student upload complete', inserted, updated, skipped: skipped.length, skippedDetails: skipped, imported_credentials });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[ADMIN] uploadStudents error:', err);
    return res.status(500).json({ message: 'Upload failed — all changes rolled back' });
  } finally {
    client.release();
  }
}

// ── Subject Upload ─────────────────────────────────────────────────────────

async function uploadSubjects(req, res) {
  if (!req.file) return res.status(400).json({ message: 'No file uploaded' });

  let parsed;
  try {
    parsed = parseSubjectFile(req.file.buffer);
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }

  let inserted = 0, updated = 0;
  const skipped = [...parsed.skipped];

  const client = await db.connect();
  try {
    await client.query('BEGIN');

    for (const row of parsed.rows) {
      const prog = await client.query('SELECT 1 FROM programs WHERE program_code=$1', [row.program_code]);
      if (prog.rows.length === 0) {
        skipped.push({ subject_code: row.subject_code, reason: `Unknown program_code: ${row.program_code}` });
        continue;
      }

      const existing = await client.query(
        'SELECT 1 FROM subjects WHERE subject_code=$1 AND program_code=$2 AND semester=$3',
        [row.subject_code, row.program_code, row.semester]
      );
      const r = await client.query(
        `INSERT INTO subjects (subject_code, short_code, subject_name, program_code, semester, type, credits)
         VALUES ($1,$2,$3,$4,$5,$6,$7)
         ON CONFLICT (subject_code, program_code, semester) DO UPDATE
           SET short_code=EXCLUDED.short_code, subject_name=EXCLUDED.subject_name,
               type=EXCLUDED.type, credits=EXCLUDED.credits
         RETURNING *`,
        [row.subject_code, row.short_code, row.subject_name, row.program_code, row.semester, row.type, row.credits]
      );
      if (existing.rows.length === 0) inserted++; else updated++;
    }

    await client.query('COMMIT');
    return res.json({ message: 'Subject upload complete', inserted, updated, skipped: skipped.length, skippedDetails: skipped });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[ADMIN] uploadSubjects error:', err);
    return res.status(500).json({ message: 'Upload failed — all changes rolled back' });
  } finally {
    client.release();
  }
}

// ── Advisor Upload ─────────────────────────────────────────────────────────

async function uploadAdvisors(req, res) {
  if (!req.file) return res.status(400).json({ message: 'No file uploaded' });

  let parsed;
  try {
    parsed = parseAdvisorFile(req.file.buffer);
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }

  const rounds = Number(process.env.BCRYPT_ROUNDS || 10);
  let inserted = 0, updated = 0;
  const skipped = [...parsed.skipped];
  const imported_credentials = [];

  const client = await db.connect();
  try {
    await client.query('BEGIN');

    for (const row of parsed.rows) {
      const prog = await client.query('SELECT 1 FROM programs WHERE program_code=$1', [row.program_code]);
      if (prog.rows.length === 0) {
        skipped.push({ email: row.email, reason: `Unknown program_code: ${row.program_code}` });
        continue;
      }

      const existing = await client.query('SELECT user_id FROM users WHERE email=$1', [row.email]);
      if (existing.rows.length === 0) {
        const temp_password = Math.random().toString(36).slice(2, 8);
        const password_hash = await bcrypt.hash(temp_password, rounds);
        imported_credentials.push({ identifier: row.email, temp_password });

        await client.query(
          `INSERT INTO users (name, email, password_hash, role, program_code, semester)
           VALUES ($1,$2,$3,'advisor',$4,$5)`,
          [row.name, row.email, password_hash, row.program_code, row.semester]
        );
        inserted++;
      } else {
        await client.query(
          `UPDATE users SET name=$1, program_code=$2, semester=$3, updated_at=CURRENT_TIMESTAMP WHERE email=$4`,
          [row.name, row.program_code, row.semester, row.email]
        );
        updated++;
      }
    }

    await client.query('COMMIT');
    return res.json({ message: 'Advisor upload complete', inserted, updated, skipped: skipped.length, skippedDetails: skipped, imported_credentials });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[ADMIN] uploadAdvisors error:', err);
    return res.status(500).json({ message: 'Upload failed — all changes rolled back' });
  } finally {
    client.release();
  }
}

// ── Advisor Management ─────────────────────────────────────────────────────

async function listAdvisors(req, res) {
  try {
    const advisors = await userModel.listAdvisors();
    return res.json({ advisors });
  } catch (err) {
    return res.status(500).json({ message: 'Internal server error' });
  }
}

async function deleteAdvisor(req, res) {
  try {
    await userModel.softDeleteAdvisor(req.params.id);
    return res.json({ message: 'Advisor deactivated' });
  } catch (err) {
    return res.status(500).json({ message: 'Internal server error' });
  }
}

async function reactivateAdvisor(req, res) {
  try {
    await userModel.reactivateAdvisor(req.params.id);
    return res.json({ message: 'Advisor reactivated' });
  } catch (err) {
    return res.status(500).json({ message: 'Internal server error' });
  }
}

async function toggleStudentStatus(req, res) {
  try {
    const { status } = req.body;
    await studentModel.toggleStatus(req.params.id, status);
    return res.json({ message: 'Status updated' });
  } catch (err) {
    return res.status(500).json({ message: 'Internal server error' });
  }
}

// ── Create Admin ───────────────────────────────────────────────────────────

async function createAdmin(req, res) {
  const { name, email } = req.body;
  if (!name || !email) return res.status(400).json({ message: 'name and email are required' });

  const rounds = Number(process.env.BCRYPT_ROUNDS || 10);
  const randomPin = String(Math.floor(1000 + Math.random() * 9000));
  const defaultPassword = `Admin@${randomPin}`;
  const password_hash = await bcrypt.hash(defaultPassword, rounds);

  try {
    const user = await userModel.createUser({ name, email: sanitiseString(email), password_hash, role: 'admin' });
    if (!user) return res.status(409).json({ message: 'Email already exists' });
    return res.status(201).json({ message: 'Admin created', defaultPassword, user: { user_id: user.user_id, name, email } });
  } catch (err) {
    console.error('[ADMIN] createAdmin error:', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

// ── Exam Events ────────────────────────────────────────────────────────────

async function bulkCreateEvents(req, res) {
  const {
    programs, semesters, event_type, academic_year,
    registration_start, registration_end, late_fee_end,
    exam_start, exam_end, base_fee, late_fee,
  } = req.body;

  if (!programs?.length || !semesters?.length || !event_type || !academic_year) {
    return res.status(400).json({ message: 'programs, semesters, event_type, and academic_year are required' });
  }

  const dateError = validateEventDates({ registration_start, registration_end, late_fee_end, exam_start, exam_end });
  if (dateError) return res.status(400).json({ message: dateError });

  const created = [], skipped = [];

  for (const program_code of programs) {
    for (const semester of semesters) {
      try {
        const ev = await examEventModel.create({
          program_code, semester, academic_year, event_type,
          registration_start, registration_end, late_fee_end,
          exam_start, exam_end,
          base_fee: base_fee || 1000,
          late_fee: late_fee || 0,
        });
        if (ev) created.push({ program_code, semester });
        else skipped.push({ program_code, semester, reason: 'Already exists' });
      } catch (err) {
        skipped.push({ program_code, semester, reason: err.message });
      }
    }
  }

  return res.status(201).json({ message: 'Bulk event creation complete', created: created.length, skipped: skipped.length, skippedDetails: skipped });
}

async function listEvents(req, res) {
  try {
    const events = await examEventModel.listAll();
    return res.json({ events });
  } catch (err) {
    return res.status(500).json({ message: 'Internal server error' });
  }
}

async function listSubjectsForEvent(req, res) {
  const { event_id } = req.query;
  if (!event_id) return res.status(400).json({ message: 'event_id is required' });

  try {
    const event = await examEventModel.findById(event_id);
    if (!event) return res.status(404).json({ message: 'Event not found' });

    const subjects = await subjectModel.findByProgramSemester(event.program_code, event.semester);
    return res.json({ subjects });
  } catch (err) {
    console.error('[ADMIN] listSubjectsForEvent error:', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

async function deleteEvent(req, res) {
  const { id } = req.params;
  try {
    const r = await registrationModel.countByEvent(id);
    const total = parseInt(r.confirmed) + parseInt(r.initiated) + parseInt(r.failed);

    if (total === 0) {
      await examEventModel.hardDelete(id);
      return res.json({ message: 'Event deleted' });
    } else {
      await examEventModel.cancel(id);
      return res.json({ message: 'Event has registrations — marked as cancelled instead of deleted' });
    }
  } catch (err) {
    console.error('[ADMIN] deleteEvent error:', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

// ── Registrations ──────────────────────────────────────────────────────────

async function listRegistrations(req, res) {
  const { event_id } = req.query;
  if (!event_id) return res.status(400).json({ message: 'event_id is required' });
  try {
    const registrations = await registrationModel.listByEvent(event_id);
    return res.json({ registrations });
  } catch (err) {
    return res.status(500).json({ message: 'Internal server error' });
  }
}

async function confirmPaymentManual(req, res) {
  const { id } = req.params;
  try {
    const reg = await registrationModel.findById(id);
    if (!reg) return res.status(404).json({ message: 'Registration not found' });
    if (reg.payment_status === 'CONFIRMED') return res.status(409).json({ message: 'Already confirmed' });

    const client = await db.connect();
    try {
      await client.query('BEGIN');
      const fee = reg.fee_paid || reg.base_fee;
      const reference = `manual_${Date.now()}`;
      await registrationModel.confirmPayment(id, reference, fee, client);
      await registrationSubjectModel.insertSnapshot(id, reg.program_code, reg.semester, client);
      await client.query('COMMIT');

      return res.json({ message: 'Payment confirmed manually', payment_reference: reference });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  } catch (err) {
    console.error('[ADMIN] confirmPaymentManual error:', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

async function graceRegistration(req, res) {
  const { student_id, event_id, reason } = req.body;
  if (!student_id || !event_id) return res.status(400).json({ message: 'student_id and event_id are required' });

  try {
    const event = await examEventModel.findById(event_id);
    if (!event) return res.status(404).json({ message: 'Event not found' });

    const reg = await registrationModel.createManual({ student_id, event_id, fee_paid: event.base_fee });
    if (!reg) return res.status(409).json({ message: 'Registration already exists' });

    return res.status(201).json({ message: 'Grace registration created', registration: reg });
  } catch (err) {
    console.error('[ADMIN] graceRegistration error:', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

// ── Schedule ───────────────────────────────────────────────────────────────

async function createScheduleEntry(req, res) {
  const { event_id, subject_id, exam_date, start_time, end_time, session, is_honors } = req.body;
  if (!event_id || !subject_id || !exam_date || !start_time || !end_time || !session) {
    return res.status(400).json({ message: 'event_id, subject_id, exam_date, start_time, end_time, session are required' });
  }
  try {
    const entry = await scheduleModel.create({ event_id, subject_id, exam_date, start_time, end_time, session, is_honors });
    return res.status(201).json({ message: 'Schedule entry created', entry });
  } catch (err) {
    console.error('[ADMIN] createScheduleEntry error:', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

async function updateScheduleEntry(req, res) {
  const { id } = req.params;
  const { exam_date, start_time, end_time, session, is_honors } = req.body;
  try {
    const entry = await scheduleModel.update(id, { exam_date, start_time, end_time, session, is_honors });
    if (!entry) return res.status(404).json({ message: 'Schedule entry not found' });
    return res.json({ message: 'Schedule updated', entry });
  } catch (err) {
    return res.status(500).json({ message: 'Internal server error' });
  }
}

async function listSchedule(req, res) {
  const { event_id } = req.query;
  if (!event_id) return res.status(400).json({ message: 'event_id is required' });
  try {
    const schedule = await scheduleModel.listByEvent(event_id);
    return res.json({ schedule });
  } catch (err) {
    return res.status(500).json({ message: 'Internal server error' });
  }
}

async function cloneSchedule(req, res) {
  const { source_event_id, target_event_id } = req.body;
  if (!source_event_id || !target_event_id) {
    return res.status(400).json({ message: 'source_event_id and target_event_id are required' });
  }
  try {
    const targetEvent = await examEventModel.findById(target_event_id);
    if (!targetEvent) return res.status(404).json({ message: 'Target event not found' });
    await scheduleModel.cloneSchedule(source_event_id, target_event_id, targetEvent.program_code);
    return res.json({ message: 'Schedule cloned successfully' });
  } catch (err) {
    console.error('[ADMIN] cloneSchedule error:', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

// ── Admit Card Batch Generation ────────────────────────────────────────────

async function generateAdmitCards(req, res) {
  const { event_id } = req.body;
  if (!event_id) return res.status(400).json({ message: 'event_id is required' });

  try {
    const attCount = await attendanceModel.countByEvent(event_id);
    const schedCount = await scheduleModel.countByEvent(event_id);
    const regCount = await registrationModel.countByEvent(event_id);

    const warnings = [];
    if (attCount === 0) warnings.push('Attendance not yet uploaded for this event');
    if (schedCount === 0) warnings.push('Schedule not yet created for this event');
    if (parseInt(regCount.confirmed) === 0) {
      return res.status(400).json({ message: 'No confirmed registrations found', warnings });
    }

    // Return pre-flight info — frontend calls this first then confirms
    return res.json({
      message: 'Pre-flight check complete',
      warnings,
      confirmed_registrations: regCount.confirmed,
      event_id,
    });
  } catch (err) {
    console.error('[ADMIN] generateAdmitCards error:', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

// ── Dashboard Summary ──────────────────────────────────────────────────────

async function dashboardSummary(req, res) {
  try {
    const studentCount = await db.query('SELECT COUNT(*) FROM students');
    const advisorCount = await db.query("SELECT COUNT(*) FROM users WHERE role='advisor' AND is_active=TRUE");
    const programCount = await db.query('SELECT COUNT(*) FROM programs');
    
    const eventsResult = await db.query(
      `SELECT e.event_id, e.program_code, e.semester, e.academic_year, e.event_type,
              p.degree_type, p.branch_name
       FROM exam_events e
       JOIN programs p ON e.program_code = p.program_code
       WHERE e.is_cancelled = FALSE
       ORDER BY e.academic_year DESC, e.program_code, e.semester`
    );

    const summary = await Promise.all(eventsResult.rows.map(async (ev) => {
      const reg = await registrationModel.countByEvent(ev.event_id);
      const attCount = await attendanceModel.countByEvent(ev.event_id);
      const schedCount = await scheduleModel.countByEvent(ev.event_id);
      return {
        event_id: ev.event_id,
        label: `${ev.degree_type} ${ev.branch_name} Sem ${ev.semester} — ${ev.event_type} — ${ev.academic_year}`,
        program_code: ev.program_code,
        semester: ev.semester,
        academic_year: ev.academic_year,
        event_type: ev.event_type,
        registrations_confirmed: parseInt(reg.confirmed),
        registrations_pending: parseInt(reg.initiated),
        attendance_uploaded: attCount > 0,
        schedule_created: schedCount > 0,
      };
    }));

    return res.json({
      total_students: parseInt(studentCount.rows[0].count),
      total_advisors: parseInt(advisorCount.rows[0].count),
      total_programs: parseInt(programCount.rows[0].count),
      active_events: eventsResult.rows.length,
      summary
    });
  } catch (err) {
    console.error('[ADMIN] dashboardSummary error:', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

// ── Reports ────────────────────────────────────────────────────────────────

async function getReport(req, res) {
  const { event_id, format } = req.query;
  if (!event_id) return res.status(400).json({ message: 'event_id is required' });
  try {
    if (format === 'pdf') {
      return await generatePDFReport(res, event_id);
    } else {
      return await generateCSVReport(res, event_id);
    }
  } catch (err) {
    console.error('[ADMIN] getReport error:', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

// ── Student CRUD Operations ──────────────────────────────────────────────────

async function listStudents(req, res) {
  try {
    const students = await studentModel.listAll();
    return res.json({ students });
  } catch (err) {
    console.error('[ADMIN] listStudents error:', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

async function createStudent(req, res) {
  const { reg_no, name, email, program_code, semester, status, cgpa } = req.body;
  if (!reg_no || !name || !program_code || !semester) {
    return res.status(400).json({ message: 'Missing required fields' });
  }
  
  try {
    const existing = await studentModel.findByRegNo(reg_no);
    if (existing) {
      return res.status(400).json({ message: 'Student with this registration number already exists.' });
    }
    const password_hash = await bcrypt.hash(reg_no, Number(process.env.BCRYPT_ROUNDS || 10));
    const student = await studentModel.upsert({ reg_no, name, email, program_code, semester, status: status || 'ACTIVE', password_hash, cgpa: cgpa || 0 });
    return res.status(201).json({ message: 'Student created successfully', student });
  } catch (err) {
    console.error('[ADMIN] createStudent error:', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

async function updateStudent(req, res) {
  const { id } = req.params;
  const { name, email, program_code, semester, status, cgpa } = req.body;
  
  try {
    const existing = await studentModel.findById(id);
    if (!existing) {
      return res.status(404).json({ message: 'Student not found.' });
    }
    const student = await studentModel.updateManual(id, { name, email, program_code, semester, status, cgpa });
    return res.json({ message: 'Student updated successfully', student });
  } catch (err) {
    console.error('[ADMIN] updateStudent error:', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

async function deleteStudent(req, res) {
  const { id } = req.params;
  
  try {
    const existing = await studentModel.findById(id);
    if (!existing) {
      return res.status(404).json({ message: 'Student not found.' });
    }
    const result = await studentModel.attemptDelete(id);
    if (!result.success) {
      return res.status(400).json({ 
        message: 'This student has historical academic records (registrations/attendance) and cannot be deleted. You can mark them as DETAINED or GRADUATED instead.' 
      });
    }
    return res.json({ message: 'Student deleted safely.' });
  } catch (err) {
    console.error('[ADMIN] deleteStudent error:', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

module.exports = {
  createProgram, listPrograms,
  uploadStudents, uploadSubjects, uploadAdvisors,
  listAdvisors, deleteAdvisor, reactivateAdvisor,
  createAdmin, toggleStudentStatus, listStudents, createStudent, updateStudent, deleteStudent,
  bulkCreateEvents, listEvents, listSubjectsForEvent, deleteEvent,
  listRegistrations, confirmPaymentManual, graceRegistration,
  createScheduleEntry, updateScheduleEntry, listSchedule, cloneSchedule,
  generateAdmitCards,
  dashboardSummary,
  getReport,
};

const db = require('../config/db');
const examEventModel = require('../models/examEventModel');
const registrationModel = require('../models/registrationModel');
const registrationSubjectModel = require('../models/registrationSubjectModel');
const subjectModel = require('../models/subjectModel');
const scheduleModel = require('../models/scheduleModel');
const attendanceModel = require('../models/attendanceModel');
const { generateAdmitCard } = require('../services/pdfGenerator');

async function getProfile(req, res) {
  try {
    const { user_id } = req.user;

    const result = await db.query(
      `SELECT student_id, reg_no, name, email, program_code, semester, status, cgpa
       FROM students
       WHERE student_id = $1`,
      [user_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Student not found' });
    }

    return res.status(200).json({ profile: result.rows[0] });
  } catch (error) {
    return res.status(500).json({ message: 'Internal server error' });
  }
}

/**
 * GET /api/v1/student/events
 * Open exam events for the student's program/semester.
 */
async function listEvents(req, res) {
  try {
    const { user_id } = req.user;
    const studentResult = await db.query(
      'SELECT program_code, semester, status, cgpa FROM students WHERE student_id=$1', [user_id]
    );
    if (studentResult.rows.length === 0) return res.status(404).json({ message: 'Student not found' });
    const student = studentResult.rows[0];

    const events = await examEventModel.listForStudent(student.program_code, student.semester);

    // For each event, check if student has an existing registration
    const enriched = await Promise.all(events.map(async (ev) => {
      const reg = await registrationModel.findByStudentAndEvent(user_id, ev.event_id);
      const today = new Date();
      const regEnd = new Date(ev.registration_end);
      const lateFeeEnd = new Date(ev.late_fee_end);

      let fee_to_pay, window_status;
      if (today <= regEnd) {
        fee_to_pay = ev.base_fee;
        window_status = 'OPEN';
      } else if (today <= lateFeeEnd) {
        fee_to_pay = ev.base_fee + ev.late_fee;
        window_status = 'LATE';
      } else {
        fee_to_pay = null;
        window_status = 'CLOSED';
      }

      return {
        ...ev,
        fee_to_pay,
        window_status,
        existing_registration: reg ? {
          registration_id: reg.registration_id,
          payment_status: reg.payment_status,
        } : null,
      };
    }));

    return res.json({ events: enriched, student_status: student.status });
  } catch (err) {
    console.error('[STUDENT] listEvents error:', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

/**
 * POST /api/v1/student/register
 * Body: { event_id }
 */
async function registerForExam(req, res) {
  const { user_id } = req.user;
  const { event_id } = req.body;

  if (!event_id) return res.status(400).json({ message: 'event_id is required' });

  try {
    const studentResult = await db.query(
      'SELECT program_code, semester, status, cgpa FROM students WHERE student_id=$1', [user_id]
    );
    if (studentResult.rows.length === 0) return res.status(404).json({ message: 'Student not found' });
    const student = studentResult.rows[0];

    // Rule 15 — DETAINED/GRADUATED block
    if (student.status !== 'ACTIVE') {
      return res.status(403).json({ message: `Cannot register: your account status is ${student.status}` });
    }

    const event = await examEventModel.findById(event_id);
    if (!event || event.is_cancelled) return res.status(404).json({ message: 'Event not found or cancelled' });
    if (event.program_code !== student.program_code || event.semester !== student.semester) {
      return res.status(403).json({ message: 'This event is not available for your program or semester' });
    }

    if (student.semester > 1 && event.minimum_cgpa > 0) {
      const cgpa = Number(student.cgpa);
      const min_cgpa = Number(event.minimum_cgpa);
      if (cgpa < min_cgpa) {
        return res.status(403).json({ message: `Cannot register: your CGPA (${cgpa}) is below the required minimum (${min_cgpa})` });
      }
    }

    // Rule 16 — Zero subjects guard
    const theorySubjects = await subjectModel.findTheoryByProgramSemester(student.program_code, student.semester);
    if (theorySubjects.length === 0) {
      return res.status(400).json({ message: 'Subjects not configured for your program/semester. Contact admin.' });
    }

    // Rule 18 — Fee determination
    const today = new Date();
    const regEnd = new Date(event.registration_end);
    const lateFeeEnd = new Date(event.late_fee_end);

    if (today > lateFeeEnd) {
      return res.status(400).json({ message: 'Registration window has closed for this event.' });
    }

    const fee_to_pay = today <= regEnd ? event.base_fee : event.base_fee + event.late_fee;

    // Rule 20 — Check for existing FAILED registration (resume) or INITIATED
    const existing = await registrationModel.findByStudentAndEvent(user_id, event_id);
    if (existing) {
      if (existing.payment_status === 'CONFIRMED') {
        return res.status(409).json({ message: 'Already registered and payment confirmed.' });
      }
      if (existing.payment_status === 'INITIATED') {
        return res.status(409).json({ message: 'Already registered. Please complete payment.', registration_id: existing.registration_id });
      }
      if (existing.payment_status === 'FAILED') {
        // Reset to INITIATED — reuse row
        await registrationModel.resetToInitiated(existing.registration_id, fee_to_pay);
        return res.json({ message: 'Registration resumed', registration_id: existing.registration_id, fee_to_pay });
      }
    }

    const reg = await registrationModel.create({ student_id: user_id, event_id, fee_paid: fee_to_pay });
    if (!reg) return res.status(409).json({ message: 'Registration conflict' });

    return res.status(201).json({ message: 'Registration created', registration_id: reg.registration_id, fee_to_pay });
  } catch (err) {
    console.error('[STUDENT] registerForExam error:', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

/**
 * GET /api/v1/student/registrations
 * All confirmed registrations (admit card list).
 */
async function listRegistrations(req, res) {
  const { user_id } = req.user;
  try {
    const registrations = await registrationModel.listConfirmedByStudent(user_id);
    return res.json({ registrations });
  } catch (err) {
    return res.status(500).json({ message: 'Internal server error' });
  }
}

/**
 * GET /api/v1/student/schedule?event_id=
 */
async function getSchedule(req, res) {
  const { user_id } = req.user;
  const { event_id } = req.query;
  if (!event_id) return res.status(400).json({ message: 'event_id is required' });

  try {
    const reg = await registrationModel.findByStudentAndEvent(user_id, event_id);
    if (!reg || reg.payment_status !== 'CONFIRMED') {
      return res.status(403).json({ message: 'No confirmed registration for this event' });
    }

    const schedule = await scheduleModel.scheduleForRegistration(event_id, reg.registration_id);
    return res.json({ schedule });
  } catch (err) {
    return res.status(500).json({ message: 'Internal server error' });
  }
}

/**
 * GET /api/v1/student/admit-card?event_id=
 * Dynamically generates and streams an admit card PDF.
 */
async function downloadAdmitCard(req, res) {
  const { user_id } = req.user;
  const { event_id } = req.query;
  if (!event_id) return res.status(400).json({ message: 'event_id is required' });

  try {
    const studentResult = await db.query(
      `SELECT student_id, reg_no, name, program_code, semester
       FROM students WHERE student_id=$1`, [user_id]
    );
    if (studentResult.rows.length === 0) return res.status(404).json({ message: 'Student not found' });
    const student = studentResult.rows[0];

    const reg = await registrationModel.findByStudentAndEvent(user_id, event_id);
    if (!reg || reg.payment_status !== 'CONFIRMED') {
      return res.status(403).json({ message: 'No confirmed registration for this event' });
    }

    const eventResult = await db.query(
      `SELECT e.*, p.degree_type, p.branch_name FROM exam_events e
       JOIN programs p ON e.program_code = p.program_code
       WHERE e.event_id=$1`, [event_id]
    );
    if (eventResult.rows.length === 0) return res.status(404).json({ message: 'Event not found' });
    const event = eventResult.rows[0];

    // Get subject eligibility (registered subjects + attendance)
    const attendanceRows = await attendanceModel.getForRegistration(reg.registration_id);

    // Get exam schedule (with honours conditional)
    const schedule = await scheduleModel.scheduleForRegistration(event_id, reg.registration_id);

    generateAdmitCard(res, {
      student,
      event,
      subjects: attendanceRows,
      schedule,
    });
  } catch (err) {
    console.error('[STUDENT] downloadAdmitCard error:', err);
    if (!res.headersSent) {
      return res.status(500).json({ message: 'Failed to generate admit card' });
    }
  }
}

module.exports = { getProfile, listEvents, registerForExam, listRegistrations, getSchedule, downloadAdmitCard };

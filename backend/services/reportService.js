const db = require('../config/db');
const XLSX = require('xlsx');
const PDFDocument = require('pdfkit');

/**
 * Get full report data for an event.
 */
async function getReportData(event_id) {
  const eventResult = await db.query(
    `SELECT e.*, p.degree_type, p.branch_name
     FROM exam_events e
     JOIN programs p ON e.program_code = p.program_code
     WHERE e.event_id = $1`,
    [event_id]
  );
  if (eventResult.rows.length === 0) return null;
  const event = eventResult.rows[0];

  // Registration breakdown
  const regResult = await db.query(
    `SELECT
       COUNT(*) AS total_registrations,
       COUNT(*) FILTER (WHERE payment_status = 'CONFIRMED') AS confirmed,
       COUNT(*) FILTER (WHERE payment_status = 'INITIATED') AS initiated,
       COUNT(*) FILTER (WHERE payment_status = 'FAILED') AS failed,
       SUM(fee_paid) FILTER (WHERE payment_status = 'CONFIRMED') AS total_fees_collected
     FROM registrations
     WHERE event_id = $1`,
    [event_id]
  );

  // Eligibility per subject
  const eligResult = await db.query(
    `SELECT s.subject_code, s.subject_name,
       COUNT(DISTINCT rs.registration_id) AS registered_students,
       COUNT(DISTINCT a.student_id) FILTER (WHERE a.attendance_percentage >= 75) AS eligible,
       COUNT(DISTINCT a.student_id) FILTER (WHERE a.attendance_percentage < 75)  AS not_eligible
     FROM registration_subjects rs
     JOIN subjects s ON rs.subject_id = s.subject_id
     JOIN registrations r ON rs.registration_id = r.registration_id
       AND r.event_id = $1 AND r.payment_status = 'CONFIRMED'
     LEFT JOIN attendance a ON a.subject_id = rs.subject_id
       AND a.student_id = r.student_id AND a.event_id = $1
     GROUP BY s.subject_code, s.subject_name
     ORDER BY s.subject_name`,
    [event_id]
  );

  return {
    event,
    registrations: regResult.rows[0],
    subjectEligibility: eligResult.rows,
  };
}

/**
 * Generate a CSV report and pipe to response.
 */
async function generateCSVReport(res, event_id) {
  const data = await getReportData(event_id);
  if (!data) return res.status(404).json({ message: 'Event not found' });

  const { event, registrations, subjectEligibility } = data;

  const wb = XLSX.utils.book_new();

  // Sheet 1: Summary
  const summaryData = [
    ['Field', 'Value'],
    ['Programme', `${event.degree_type} — ${event.branch_name}`],
    ['Semester', event.semester],
    ['Academic Year', event.academic_year],
    ['Event Type', event.event_type],
    ['Total Registrations', registrations.total_registrations],
    ['Confirmed', registrations.confirmed],
    ['Pending (Initiated)', registrations.initiated],
    ['Failed', registrations.failed],
    ['Total Fees Collected (₹)', registrations.total_fees_collected || 0],
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(summaryData), 'Summary');

  // Sheet 2: Eligibility
  const eligData = [['Subject Code', 'Subject Name', 'Registered', 'Eligible', 'Not Eligible']];
  for (const s of subjectEligibility) {
    eligData.push([s.subject_code, s.subject_name, s.registered_students, s.eligible, s.not_eligible]);
  }
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(eligData), 'Eligibility');

  const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="report_event_${event_id}.xlsx"`);
  res.send(buffer);
}

/**
 * Generate a PDF report and pipe to response.
 */
async function generatePDFReport(res, event_id) {
  const data = await getReportData(event_id);
  if (!data) return res.status(404).json({ message: 'Event not found' });

  const { event, registrations, subjectEligibility } = data;

  const doc = new PDFDocument({ margin: 50 });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="report_event_${event_id}.pdf"`);
  doc.pipe(res);

  doc.fontSize(16).font('Helvetica-Bold').text('Exam Registration Report', { align: 'center' });
  doc.fontSize(11).font('Helvetica')
     .text(`${event.degree_type} — ${event.branch_name} | Sem ${event.semester} | ${event.academic_year} | ${event.event_type}`, { align: 'center' });
  doc.moveDown();

  doc.font('Helvetica-Bold').fontSize(12).text('Registration Summary');
  doc.font('Helvetica').fontSize(10);
  doc.text(`Total Registrations: ${registrations.total_registrations}`);
  doc.text(`Confirmed: ${registrations.confirmed}`);
  doc.text(`Pending: ${registrations.initiated}`);
  doc.text(`Failed: ${registrations.failed}`);
  doc.text(`Total Fees Collected: ₹${registrations.total_fees_collected || 0}`);
  doc.moveDown();

  doc.font('Helvetica-Bold').fontSize(12).text('Subject-wise Eligibility');
  doc.moveDown(0.3);
  doc.font('Helvetica-Bold').fontSize(9);
  const rowY = doc.y;
  doc.text('Code', 50, rowY, { width: 70 });
  doc.text('Subject', 130, rowY, { width: 200 });
  doc.text('Registered', 340, rowY, { width: 70 });
  doc.text('Eligible', 420, rowY, { width: 60 });
  doc.text('Not Eligible', 490, rowY, { width: 80 });
  doc.moveDown(0.3);
  doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke();

  doc.font('Helvetica').fontSize(9);
  for (const s of subjectEligibility) {
    const y = doc.y;
    doc.text(s.subject_code, 50, y, { width: 70 });
    doc.text(s.subject_name, 130, y, { width: 200 });
    doc.text(String(s.registered_students), 340, y, { width: 70 });
    doc.text(String(s.eligible), 420, y, { width: 60 });
    doc.text(String(s.not_eligible), 490, y, { width: 80 });
    doc.moveDown(0.3);
  }

  doc.end();
}

module.exports = { getReportData, generateCSVReport, generatePDFReport };

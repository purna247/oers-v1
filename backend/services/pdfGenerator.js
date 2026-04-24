const PDFDocument = require('pdfkit');

/**
 * Generates an admit card PDF and pipes it to the response stream.
 *
 * @param {object} res - Express response (stream target)
 * @param {object} data
 *   data.student   - { name, reg_no, program_code, semester }
 *   data.event     - { academic_year, event_type, exam_start, exam_end, degree_type, branch_name }
 *   data.subjects  - [{ subject_code, subject_name, attendance_percentage }]
 *   data.schedule  - [{ subject_code, subject_name, exam_date, start_time, end_time, session }]
 */
function generateAdmitCard(res, data) {
  const { student, event, subjects, schedule } = data;

  const doc = new PDFDocument({ margin: 50, size: 'A4' });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="admit_card_${student.reg_no}_${event.academic_year}.pdf"`
  );
  doc.pipe(res);

  // ── Header ──────────────────────────────────────────────────────────────
  doc.fontSize(18).font('Helvetica-Bold').text('ADMIT CARD', { align: 'center' });
  doc.fontSize(13).font('Helvetica').text('Online Examination Registration System', { align: 'center' });
  doc.moveDown(0.5);
  doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke();
  doc.moveDown(0.5);

  // ── Student Info ─────────────────────────────────────────────────────────
  const info = [
    ['Student Name', student.name],
    ['Registration No', student.reg_no],
    ['Programme', `${event.degree_type} — ${event.branch_name}`],
    ['Semester', student.semester],
    ['Academic Year', event.academic_year],
    ['Exam Type', event.event_type],
  ];

  doc.fontSize(11);
  for (const [label, value] of info) {
    doc.font('Helvetica-Bold').text(`${label}: `, { continued: true });
    doc.font('Helvetica').text(String(value));
  }
  doc.moveDown(0.5);
  doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke();
  doc.moveDown(0.5);

  // ── Subject Eligibility Table ─────────────────────────────────────────────
  doc.fontSize(12).font('Helvetica-Bold').text('Subject Eligibility');
  doc.moveDown(0.3);

  // Column widths: subject_code 90, subject_name 240, attendance 80, status 90
  const cols = { code: 50, name: 150, attendance: 370, status: 450 };
  doc.fontSize(10).font('Helvetica-Bold');
  doc.text('Code', cols.code, doc.y, { width: 90 });
  const headerY = doc.y - doc.currentLineHeight();
  doc.text('Subject', cols.name, headerY, { width: 190 });
  doc.text('Attendance %', cols.attendance, headerY, { width: 75 });
  doc.text('Eligibility', cols.status, headerY, { width: 90 });
  doc.moveDown(0.2);
  doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke();
  doc.moveDown(0.2);

  doc.font('Helvetica').fontSize(9);
  for (const subj of subjects) {
    const pct = subj.attendance_percentage !== null ? Number(subj.attendance_percentage).toFixed(1) + '%' : '—';
    const eligible = subj.attendance_percentage !== null && subj.attendance_percentage >= 75;
    const status = subj.attendance_percentage !== null ? (eligible ? 'ELIGIBLE' : 'NOT ELIGIBLE') : 'NOT ELIGIBLE';

    const rowY = doc.y;
    doc.text(subj.subject_code || '—', cols.code, rowY, { width: 90 });
    doc.text(subj.subject_name, cols.name, rowY, { width: 190 });
    doc.text(pct, cols.attendance, rowY, { width: 75 });
    doc.fillColor(eligible ? '#006400' : '#cc0000')
       .text(status, cols.status, rowY, { width: 90 });
    doc.fillColor('#000000');
    doc.moveDown(0.3);
  }

  doc.moveDown(0.5);
  doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke();
  doc.moveDown(0.5);

  // ── Exam Schedule ─────────────────────────────────────────────────────────
  doc.fontSize(12).font('Helvetica-Bold').text('Exam Schedule');
  doc.moveDown(0.3);

  if (schedule.length === 0) {
    doc.fontSize(10).font('Helvetica').fillColor('#888').text('Schedule TBD — check the portal closer to exam date.');
    doc.fillColor('#000');
  } else {
    const scols = { date: 50, subj: 140, time: 360, session: 460 };
    doc.fontSize(10).font('Helvetica-Bold');
    const schY = doc.y;
    doc.text('Date', scols.date, schY, { width: 80 });
    doc.text('Subject', scols.subj, schY, { width: 210 });
    doc.text('Time', scols.time, schY, { width: 90 });
    doc.text('Session', scols.session, schY, { width: 80 });
    doc.moveDown(0.2);
    doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke();
    doc.moveDown(0.2);

    doc.font('Helvetica').fontSize(9);
    for (const slot of schedule) {
      const rowY = doc.y;
      const dateStr = slot.exam_date ? new Date(slot.exam_date).toLocaleDateString('en-IN') : 'TBD';
      const timeStr = slot.start_time && slot.end_time
        ? `${slot.start_time.slice(0,5)} – ${slot.end_time.slice(0,5)}`
        : 'TBD';
      doc.text(dateStr, scols.date, rowY, { width: 80 });
      doc.text(slot.subject_name, scols.subj, rowY, { width: 210 });
      doc.text(timeStr, scols.time, rowY, { width: 90 });
      doc.text(slot.session || '—', scols.session, rowY, { width: 80 });
      doc.moveDown(0.3);
    }
  }

  // ── Footer ───────────────────────────────────────────────────────────────
  doc.moveDown(1);
  doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke();
  doc.moveDown(0.3);
  doc.fontSize(8).fillColor('#555')
     .text(`Generated on ${new Date().toLocaleString('en-IN')} — This document is computer-generated and does not require a signature.`,
           { align: 'center' });

  doc.end();
}

module.exports = { generateAdmitCard };

const XLSX = require('xlsx');
const { normaliseCode } = require('../utils/validators');

/**
 * Parse a student upload file (.xlsx or .csv).
 * Returns array of row objects.
 */
function parseStudentFile(buffer) {
  let workbook;
  try {
    workbook = XLSX.read(buffer, { type: 'buffer' });
  } catch (err) {
    throw new Error('Could not read file. Make sure it is a valid .xlsx or .csv file.');
  }

  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });

  const VALID_STATUSES = ['ACTIVE', 'DETAINED', 'GRADUATED'];
  const results = [];
  const skipped = [];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const reg_no = String(row['Reg No'] || row['reg_no'] || '').trim();
    if (!reg_no) { skipped.push({ row: i + 2, reason: 'Empty Reg No' }); continue; }

    const name = String(row['Name'] || row['name'] || '').trim();
    const email = String(row['Email'] || row['email'] || '').trim() || null;
    const program_code = String(row['Program Code'] || row['program_code'] || '').trim();
    const semRaw = String(row['Semester'] || row['semester'] || '').replace(/\D/g, '');
    const semester = parseInt(semRaw, 10);
    let status = String(row['Status'] || row['status'] || 'ACTIVE').trim().toUpperCase();

    if (!name || !program_code || isNaN(semester)) {
      skipped.push({ row: i + 2, reason: 'Missing Name, Program Code, or Semester' });
      continue;
    }

    if (!VALID_STATUSES.includes(status)) {
      skipped.push({ row: i + 2, reason: `Invalid status: ${status}` });
      continue;
    }

    results.push({ reg_no, name, email, program_code, semester, status });
  }

  // Deduplicate — last occurrence wins
  const deduped = {};
  for (const r of results) deduped[r.reg_no] = r;

  return { rows: Object.values(deduped), skipped };
}

/**
 * Parse a subject upload file (.xlsx or .csv).
 */
function parseSubjectFile(buffer) {
  let workbook;
  try {
    workbook = XLSX.read(buffer, { type: 'buffer' });
  } catch (err) {
    throw new Error('Could not read file. Make sure it is a valid .xlsx or .csv file.');
  }

  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });

  const results = [];
  const skipped = [];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const subject_code = String(row['Subject Code'] || row['subject_code'] || '').trim();
    if (!subject_code) { skipped.push({ row: i + 2, reason: 'Empty Subject Code' }); continue; }

    // Skip HONS/MINOR placeholders (all X's)
    if (/^X+$/i.test(subject_code)) { continue; }

    // Skip elective pairs
    if (subject_code.includes('/')) {
      skipped.push({ row: i + 2, reason: `Elective pair — manual handling needed: ${subject_code}` });
      continue;
    }

    const short_code_raw = String(row['Short Code'] || row['short_code'] || '').trim();
    const short_code = short_code_raw ? normaliseCode(short_code_raw) : null;
    const subject_name = String(row['Subject Name'] || row['subject_name'] || '').trim();
    const program_code = String(row['Program Code'] || row['program_code'] || '').trim();
    const semRaw = String(row['Semester'] || row['semester'] || '').replace(/\D/g, '');
    const semester = parseInt(semRaw, 10);
    const type = String(row['Type'] || row['type'] || '').trim().toUpperCase();
    const credits = parseInt(String(row['Credits'] || row['credits'] || '0'), 10) || 0;

    if (!subject_name || !program_code || isNaN(semester)) {
      skipped.push({ row: i + 2, reason: 'Missing Subject Name, Program Code, or Semester' });
      continue;
    }

    if (!['THEORY', 'LAB'].includes(type)) {
      skipped.push({ row: i + 2, reason: `Invalid type: ${type}` });
      continue;
    }

    results.push({ subject_code, short_code, subject_name, program_code, semester, type, credits });
  }

  return { rows: results, skipped };
}

/**
 * Parse an advisor upload file (.xlsx or .csv).
 */
function parseAdvisorFile(buffer) {
  let workbook;
  try {
    workbook = XLSX.read(buffer, { type: 'buffer' });
  } catch (err) {
    throw new Error('Could not read file. Make sure it is a valid .xlsx or .csv file.');
  }

  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });

  const results = [];
  const skipped = [];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const email = String(row['Email'] || row['email'] || '').trim();
    if (!email) { skipped.push({ row: i + 2, reason: 'Empty Email' }); continue; }

    const name = String(row['Name'] || row['name'] || '').trim();
    const program_code = String(row['Program Code'] || row['program_code'] || '').trim();
    const semRaw = String(row['Semester'] || row['semester'] || '').replace(/\D/g, '');
    const semester = parseInt(semRaw, 10);

    if (!name || !program_code || isNaN(semester)) {
      skipped.push({ row: i + 2, reason: 'Missing Name, Program Code, or Semester' });
      continue;
    }

    results.push({ name, email, program_code, semester });
  }

  return { rows: results, skipped };
}

/**
 * Parse an attendance file according to the spec:
 * Rows 0-2: metadata (skip)
 * Row 3: headers  (Reg No | CN | COA | ...)
 * Row 4+: data
 *
 * Returns { subjectHeaders, dataRows, ignoredColumns }
 * subjectHeaders: array of { header (normalised), colIndex }
 * dataRows: array of { reg_no, values: { [normHeader]: rawValue } }
 */
function parseAttendanceFile(buffer, subjects) {
  let workbook;
  try {
    workbook = XLSX.read(buffer, { type: 'buffer' });
  } catch (err) {
    throw new Error('Could not read file. Make sure it is a valid .xlsx or .csv file.');
  }

  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  // Use raw rows for header scanning
  const allRows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });

  // Find the header row — first row where first cell is exactly 'Reg No'
  let headerRowIdx = 3; // default per spec
  for (let i = 0; i < Math.min(allRows.length, 10); i++) {
    if (String(allRows[i][0]).trim() === 'Reg No') {
      headerRowIdx = i;
      break;
    }
  }

  const headers = allRows[headerRowIdx];
  if (!headers || String(headers[0]).trim() !== 'Reg No') {
    throw new Error('File format error: First column header must be "Reg No"');
  }

  // Build a normalised short_code → subject map from known subjects
  const subjectMap = {};
  for (const subj of subjects) {
    if (subj.short_code) subjectMap[normaliseCode(subj.short_code)] = subj;
    if (subj.subject_code) subjectMap[normaliseCode(subj.subject_code)] = subj;
  }

  const recognisedSubjects = [];
  const ignoredColumns = [];
  const colMap = []; // colMap[i] = subject or null

  for (let c = 1; c < headers.length; c++) {
    const raw = String(headers[c]).trim();
    if (!raw) { colMap.push(null); continue; }
    const norm = normaliseCode(raw);
    if (subjectMap[norm]) {
      colMap.push(subjectMap[norm]);
      if (!recognisedSubjects.find(s => s.subject_id === subjectMap[norm].subject_id)) {
        recognisedSubjects.push(subjectMap[norm]);
      }
    } else {
      colMap.push(null);
      ignoredColumns.push(raw);
    }
  }

  const dataRows = [];
  for (let r = headerRowIdx + 1; r < allRows.length; r++) {
    const rowArr = allRows[r];
    const reg_no = String(rowArr[0] || '').trim();
    if (!reg_no) continue;

    const values = {};
    for (let c = 1; c < headers.length; c++) {
      const subj = colMap[c - 1];
      if (!subj) continue;
      const raw = rowArr[c];
      const pct = parseFloat(raw);
      values[subj.subject_id] = isNaN(pct) ? 0 : Math.min(pct, 100);
    }
    dataRows.push({ reg_no, values });
  }

  return { recognisedSubjects, ignoredColumns, dataRows };
}

module.exports = { parseStudentFile, parseSubjectFile, parseAdvisorFile, parseAttendanceFile };

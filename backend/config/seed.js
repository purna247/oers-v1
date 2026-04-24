const bcrypt = require('bcrypt');
const db = require('./db');

const PROGRAMS = [
  ['BTECH_CSE', 'B.Tech', 'Computer Science & Engineering'],
  ['BTECH_ECE', 'B.Tech', 'Electronics & Communication Engineering'],
  ['BTECH_MECH', 'B.Tech', 'Mechanical Engineering'],
  ['BTECH_CIVIL', 'B.Tech', 'Civil Engineering'],
  ['BTECH_EE', 'B.Tech', 'Electrical Engineering'],
  ['BTECH_IT', 'B.Tech', 'Information Technology'],
  ['BTECH_CSAIML', 'B.Tech', 'Computer Science (AI & ML)'],
  ['BTECH_RAI', 'B.Tech', 'Robotics & Artificial Intelligence'],
  ['BTECH_BT', 'B.Tech', 'Biotechnology'],
  ['BTECH_EIE', 'B.Tech', 'Electronics & Instrumentation Engineering'],
  ['BTECH_TE', 'B.Tech', 'Textile Engineering'],
  ['BARCH', 'B.Arch', 'Architecture'],
  ['BPLAN', 'B.Plan', 'Planning'],
  ['IMSC_PHY', 'Int. M.Sc', 'Physics'],
  ['IMSC_CHEM', 'Int. M.Sc', 'Chemistry'],
  ['IMSC_MATH', 'Int. M.Sc', 'Mathematics & Computing'],
];

const ADVISORS = [
  {
    name: 'Dr. Stithapragyan Mohanty',
    email: 'sthitapragyanit@outr.ac.in',
    program_code: 'BTECH_IT',
    semester: 6,
    password: 'sthitapragyanit',
  },
  {
    name: 'Mr. Amrutanshu Pradhan',
    email: 'amrutanshuit@outr.ac.in',
    program_code: 'BTECH_IT',
    semester: 6,
    password: 'amrutanshuit',
  },
];

const SUBJECTS = [
  ['CS3102', 'DL', 'Deep Learning', 'BTECH_IT', 6, 'THEORY', 4],
  ['CS3104', 'CD', 'Compiler Design', 'BTECH_IT', 6, 'THEORY', 4],
  ['CS3202', 'DM', 'Data Mining', 'BTECH_IT', 6, 'THEORY', 4],
  ['CS3206', 'CV', 'Computer Vision', 'BTECH_IT', 6, 'THEORY', 4],
  ['BH3403', 'ED', 'Entrepreneurship Development', 'BTECH_IT', 6, 'THEORY', 2],
  ['IP3403', 'ISE', 'Industrial Safety Engineering', 'BTECH_IT', 6, 'THEORY', 2],
];

const STUDENTS = [
  ['23110625', 'ABHAY ABHINANDAN'],
  ['23110626', 'ABHIJIT PANDA'],
  ['23110627', 'ABHISEK PANDA'],
  ['23110628', 'ADITYA AGRAWAL'],
  ['23110629', 'ADITYA KUMAR PRADHAN'],
  ['23110630', 'ADITYA NARAYAN MALI'],
  ['23110551', 'ADWAIT PRASAD PANDA'],
  ['23110631', 'AKASH LAKRA'],
  ['23110632', 'AMIT KUMAR HEMBRAM'],
  ['23110633', 'ANANDITA SAHOO'],
  ['23110634', 'ANKIT KUMAR DAS'],
  ['23110635', 'ANKUSH BAG'],
  ['24120065', 'ANUSHA SANTRA'],
  ['23110636', 'ARPANA KUJUR'],
  ['23110637', 'ARPITA MOHAPATRA'],
  ['23110638', 'AYUSH DASH'],
  ['23110639', 'AYUSH SIMON BARWA'],
  ['23110640', 'B ARYA KUMARI SAMEEKSHYA'],
];

async function seedPrograms() {
  for (const [program_code, degree_type, branch_name] of PROGRAMS) {
    await db.query(
      `INSERT INTO programs (program_code, degree_type, branch_name)
       VALUES ($1, $2, $3)
       ON CONFLICT (program_code) DO NOTHING`,
      [program_code, degree_type, branch_name]
    );
  }
}

async function seedSuperAdmin() {
  const passwordHash = await bcrypt.hash('12345678', 10);
  await db.query(
    `INSERT INTO users (name, email, password_hash, role, is_active)
     VALUES ($1, $2, $3, 'admin', TRUE)
     ON CONFLICT (email) DO UPDATE
       SET name = EXCLUDED.name,
           password_hash = EXCLUDED.password_hash,
           is_active = EXCLUDED.is_active,
           updated_at = CURRENT_TIMESTAMP`,
    ['Super Admin', 'purna75288@gmail.com', passwordHash]
  );
}

async function seedAdvisors() {
  for (const advisor of ADVISORS) {
    const passwordHash = await bcrypt.hash(advisor.password, 10);
    await db.query(
      `INSERT INTO users (name, email, password_hash, role, program_code, semester, is_active)
       VALUES ($1, $2, $3, 'advisor', $4, $5, TRUE)
       ON CONFLICT (email) DO UPDATE
         SET name = EXCLUDED.name,
             password_hash = EXCLUDED.password_hash,
             program_code = EXCLUDED.program_code,
             semester = EXCLUDED.semester,
             is_active = EXCLUDED.is_active,
             updated_at = CURRENT_TIMESTAMP`,
      [advisor.name, advisor.email, passwordHash, advisor.program_code, advisor.semester]
    );
  }
}

async function seedSubjects() {
  for (const [subject_code, short_code, subject_name, program_code, semester, type, credits] of SUBJECTS) {
    await db.query(
      `INSERT INTO subjects (subject_code, short_code, subject_name, program_code, semester, type, credits)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (subject_code, program_code, semester) DO UPDATE
         SET short_code = EXCLUDED.short_code,
             subject_name = EXCLUDED.subject_name,
             type = EXCLUDED.type,
             credits = EXCLUDED.credits`,
      [subject_code, short_code, subject_name, program_code, semester, type, credits]
    );
  }
}

async function seedStudents() {
  for (const [reg_no, name] of STUDENTS) {
    const passwordHash = await bcrypt.hash(reg_no, 10);
    await db.query(
      `INSERT INTO students (reg_no, name, email, program_code, semester, status, password_hash)
       VALUES ($1, $2, NULL, 'BTECH_IT', 6, 'ACTIVE', $3)
       ON CONFLICT (reg_no) DO UPDATE
         SET name = EXCLUDED.name,
             email = EXCLUDED.email,
             program_code = EXCLUDED.program_code,
             semester = EXCLUDED.semester,
             status = EXCLUDED.status,
             password_hash = EXCLUDED.password_hash,
             updated_at = CURRENT_TIMESTAMP`,
      [reg_no, name, passwordHash]
    );
  }
}

async function seed() {
  try {
    console.log('[SEED] Starting seed...');
    await seedPrograms();
    console.log('[SEED] Programs seeded');
    await seedSuperAdmin();
    console.log('[SEED] Super admin seeded');
    await seedAdvisors();
    console.log('[SEED] Advisors seeded');
    await seedSubjects();
    console.log('[SEED] Subjects seeded');
    await seedStudents();
    console.log('[SEED] Students seeded');
    console.log('[SEED] Seed complete.');
    process.exit(0);
  } catch (error) {
    console.error('Seed failed:', error);
    process.exit(1);
  }
}

seed();

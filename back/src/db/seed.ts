import { eq, sql } from "drizzle-orm";
import { db, pool } from "./client.js";
import {
  activityLogs,
  adminProfiles,
  announcementRecipients,
  announcements,
  assessmentScores,
  assessmentWeightSets,
  assessmentWeights,
  assessments,
  assignmentDetails,
  assignmentSubmissions,
  attendanceRecords,
  classSessions,
  courseMaterials,
  departments,
  enrollments,
  instanceTeachers,
  storedFiles,
  studentProfiles,
  subjectCatalog,
  subjectInstanceTags,
  subjectInstances,
  teacherProfiles,
  users
} from "./schema/index.js";
import { hashPassword } from "../lib/password.js";

const DAY = 24 * 60 * 60 * 1000;
const now = new Date();
const addDays = (days: number) => new Date(now.getTime() + days * DAY);
const dateOnly = (value: Date) => value.toISOString().slice(0, 10);

async function main() {
  console.log("Clearing existing Klas seed data...");
  await db.execute(sql`
    TRUNCATE TABLE
      activity_logs, announcement_recipients, announcements, attendance_records,
      class_sessions, assessment_scores, assignment_submissions, assessment_weights,
      assessment_weight_sets, assignment_details, assessments, course_materials,
      stored_files, enrollments, instance_teachers, subject_instance_tags,
      subject_instances, subject_catalog, sessions, student_profiles,
      teacher_profiles, admin_profiles, departments, users
    RESTART IDENTITY CASCADE
  `);

  const [adminHash, teacherHash, studentHash] = await Promise.all([
    hashPassword("KlasAdmin123!"),
    hashPassword("KlasTeacher123!"),
    hashPassword("KlasStudent123!")
  ]);

  const [admin] = await db.insert(users).values({
    email: "jordan.mercer@klas.edu",
    passwordHash: adminHash,
    fullName: "Jordan Mercer",
    role: "admin",
    status: "active"
  }).returning();
  await db.insert(adminProfiles).values({
    userId: admin.id,
    directoryId: "ADM-1001",
    title: "Academic Administrator"
  });

  const teacherRows = await db.insert(users).values([
    { email: "elena.vance@klas.edu", passwordHash: teacherHash, fullName: "Dr. Elena Vance", role: "teacher" as const, status: "active" as const },
    { email: "marcus.chen@klas.edu", passwordHash: teacherHash, fullName: "Prof. Marcus Chen", role: "teacher" as const, status: "active" as const },
    { email: "priya.nair@klas.edu", passwordHash: teacherHash, fullName: "Dr. Priya Nair", role: "teacher" as const, status: "closed" as const },
    { email: "hannah.brooks@klas.edu", passwordHash: teacherHash, fullName: "Ms. Hannah Brooks", role: "teacher" as const, status: "active" as const },
    { email: "david.kim@klas.edu", passwordHash: teacherHash, fullName: "Mr. David Kim", role: "teacher" as const, status: "archived" as const }
  ]).returning();
  const [elena, marcus, priya, hannah, david] = teacherRows;

  const studentRows = await db.insert(users).values([
    { email: "alex.rivera@klas.edu", passwordHash: studentHash, fullName: "Alex Rivera", role: "student" as const, status: "active" as const },
    { email: "maya.patel@klas.edu", passwordHash: studentHash, fullName: "Maya Patel", role: "student" as const, status: "active" as const },
    { email: "liam.oconnor@klas.edu", passwordHash: studentHash, fullName: "Liam O'Connor", role: "student" as const, status: "closed" as const },
    { email: "sofia.chen@klas.edu", passwordHash: studentHash, fullName: "Sofia Chen", role: "student" as const, status: "active" as const },
    { email: "ethan.brooks@klas.edu", passwordHash: studentHash, fullName: "Ethan Brooks", role: "student" as const, status: "active" as const },
    { email: "noah.williams@klas.edu", passwordHash: studentHash, fullName: "Noah Williams", role: "student" as const, status: "active" as const },
    { email: "aisha.khan@klas.edu", passwordHash: studentHash, fullName: "Aisha Khan", role: "student" as const, status: "active" as const },
    { email: "lucas.martin@klas.edu", passwordHash: studentHash, fullName: "Lucas Martin", role: "student" as const, status: "active" as const }
  ]).returning();
  const [alex, maya, liam, sofia, ethan, noah, aisha, lucas] = studentRows;

  const departmentRows = await db.insert(departments).values([
    { name: "Mathematics Dept.", code: "MATH", description: "Mathematics and statistics faculty" },
    { name: "Physics Dept.", code: "PHYS", description: "Physics and laboratory science faculty" },
    { name: "Biology Dept.", code: "BIO", description: "Biology and life sciences faculty" },
    { name: "English Literature Dept.", code: "ENG", description: "English and literature faculty" },
    { name: "Computer Science Dept.", code: "CS", description: "Computer science faculty" }
  ]).returning();
  const [mathDept, physicsDept, bioDept, engDept, csDept] = departmentRows;

  const teacherProfilesRows = await db.insert(teacherProfiles).values([
    { userId: elena.id, directoryId: "FAC-101", departmentId: mathDept.id },
    { userId: marcus.id, directoryId: "FAC-102", departmentId: physicsDept.id },
    { userId: priya.id, directoryId: "FAC-103", departmentId: bioDept.id },
    { userId: hannah.id, directoryId: "FAC-104", departmentId: engDept.id },
    { userId: david.id, directoryId: "FAC-105", departmentId: csDept.id }
  ]).returning();
  const teacherDirectory = new Map<string, string>(teacherProfilesRows.map((p) => [p.userId, p.directoryId]));

  const studentProfilesRows = await db.insert(studentProfiles).values([
    { userId: alex.id, directoryId: "STU-2041", gradeLevel: "Form 1", form: "Form 1", enrollmentDate: "2026-09-01" },
    { userId: maya.id, directoryId: "STU-2044", gradeLevel: "Form 1", form: "Form 1", enrollmentDate: "2026-09-01" },
    { userId: liam.id, directoryId: "STU-2052", gradeLevel: "Form 1", form: "Form 1", enrollmentDate: "2026-09-01" },
    { userId: sofia.id, directoryId: "STU-2074", gradeLevel: "Form 2", form: "Form 2", enrollmentDate: "2026-09-01" },
    { userId: ethan.id, directoryId: "STU-2068", gradeLevel: "Form 2", form: "Form 2", enrollmentDate: "2026-09-01" },
    { userId: noah.id, directoryId: "STU-2081", gradeLevel: "Form 2", form: "Form 2", enrollmentDate: "2026-09-01" },
    { userId: aisha.id, directoryId: "STU-2088", gradeLevel: "Form 1", form: "Form 1", enrollmentDate: "2026-09-01" },
    { userId: lucas.id, directoryId: "STU-2090", gradeLevel: "Form 2", form: "Form 2", enrollmentDate: "2026-09-01" }
  ]).returning();
  const studentDirectory = new Map<string, string>(studentProfilesRows.map((p) => [p.userId, p.directoryId]));

  const catalogRows = await db.insert(subjectCatalog).values([
    { departmentId: mathDept.id, code: "MATH-101", name: "Mathematics", description: "Core calculus and linear algebra track" },
    { departmentId: physicsDept.id, code: "PHYS-101", name: "Physics", description: "Mechanics, waves, and laboratory science" },
    { departmentId: bioDept.id, code: "BIO-101", name: "Biology", description: "Cell biology and genetics" },
    { departmentId: engDept.id, code: "ENG-101", name: "English Literature", description: "Close reading and modern literature" },
    { departmentId: mathDept.id, code: "MATH-201", name: "Calculus", description: "Single-variable calculus" },
    { departmentId: mathDept.id, code: "MATH-050", name: "Algebra Foundations", description: "Foundational algebra skills" },
    { departmentId: mathDept.id, code: "MATH-210", name: "Linear Algebra", description: "Matrices and vector spaces" }
  ]).returning();
  const [mathCatalog, physicsCatalog, bioCatalog, engCatalog, calcCatalog, algCatalog, linCatalog] = catalogRows;

  const teachers = { elena, marcus, priya, hannah, david } as const;
  const students = { alex, maya, liam, sofia, ethan, noah, aisha, lucas } as const;

  type StudentKey = keyof typeof students;
  type TeacherKey = keyof typeof teachers;
  type AssessmentType = "exam" | "quiz" | "assignment" | "other";

  interface AssessmentPlan {
    type: AssessmentType;
    title: string;
    maxScore: number;
    weight: number;
    instructions?: string;
    dueDays?: number;
    attachment?: string;
    scores?: Partial<Record<StudentKey, number>>;
    submissions?: Array<{ student: StudentKey; daysAgo: number; score?: number }>;
  }

  interface SubjectPlan {
    key: string;
    catalog: typeof mathCatalog;
    displayName: string;
    batchLabel: string;
    term: string;
    year: string;
    scheduleLabel: string;
    iconKey: string;
    colorKey: string;
    status: "open" | "locked";
    welcomeNote: string;
    tags: string[];
    lead: TeacherKey;
    additionalTeachers?: TeacherKey[];
    enrolled: StudentKey[];
    notes: Array<{ title: string; sizeMB: number; daysAgo: number; body: string }>;
    announcements: Array<{ title: string; body: string; daysAgo: number }>;
    assessments: AssessmentPlan[];
    sessionTopics: string[];
  }

  const plans: SubjectPlan[] = [
    {
      key: "math-a",
      catalog: mathCatalog,
      displayName: "Mathematics — Batch A",
      batchLabel: "Batch A",
      term: "Fall",
      year: "2026",
      scheduleLabel: "Mon / Wed • 4:00 PM • Room 204",
      iconKey: "calculator",
      colorKey: "indigo",
      status: "open",
      welcomeNote: "Core calculus and linear algebra track. Review weekly lecture notes before Wednesday problem sets.",
      tags: ["groupA", "form1"],
      lead: "elena",
      enrolled: ["alex", "maya", "liam", "sofia", "ethan", "noah", "aisha"],
      notes: [
        { title: "Chapter 4: Integration Techniques", sizeMB: 2.4, daysAgo: 8, body: "Integration by parts and trigonometric substitution worked examples." },
        { title: "Chapter 3: Differential Equations", sizeMB: 1.8, daysAgo: 15, body: "Separable equations and slope fields review." }
      ],
      announcements: [
        { title: "Term 2 Exam Review Session", body: "Join us Friday at 4:00 PM in Room 204 for a full midterm review.", daysAgo: 5 }
      ],
      assessments: [
        { type: "exam", title: "Midterm Examination", maxScore: 100, weight: 35, scores: { alex: 92, maya: 96, liam: 84, sofia: 90, ethan: 88, noah: 79, aisha: 86 } },
        { type: "quiz", title: "Quiz 3: Derivatives", maxScore: 50, weight: 15, scores: { alex: 46, maya: 48, liam: 41, sofia: 45, ethan: 42, noah: 38, aisha: 44 } },
        { type: "quiz", title: "Quiz 2: Limits & Continuity", maxScore: 50, weight: 10, scores: { alex: 44, maya: 47, liam: 39, sofia: 43, ethan: 40, noah: 34, aisha: 41 } },
        {
          type: "assignment",
          title: "Integration Problem Set 1",
          maxScore: 50,
          weight: 10,
          dueDays: -10,
          instructions: "Complete all integration exercises and upload one PDF with clear working.",
          attachment: "Integration_Problem_Set_1.pdf",
          scores: { alex: 48, maya: 47, sofia: 49 },
          submissions: [
            { student: "alex", daysAgo: 11, score: 48 },
            { student: "maya", daysAgo: 11, score: 47 },
            { student: "sofia", daysAgo: 10, score: 49 },
            { student: "ethan", daysAgo: 9 },
            { student: "aisha", daysAgo: 9 }
          ]
        },
        {
          type: "assignment",
          title: "Calculus Worksheet 4",
          maxScore: 100,
          weight: 15,
          dueDays: 3,
          instructions: "Complete problems 1–12 covering integration by parts and trigonometric substitution. Show all intermediate steps and upload a single PDF.",
          attachment: "Calculus_Worksheet_4.pdf",
          scores: { alex: 88, sofia: 92 },
          submissions: [
            { student: "alex", daysAgo: 1, score: 88 },
            { student: "maya", daysAgo: 1 },
            { student: "sofia", daysAgo: 2, score: 92 }
          ]
        },
        { type: "other", title: "Algebra Diagnostic", maxScore: 40, weight: 15, scores: { alex: 35, maya: 37, liam: 30, sofia: 34, ethan: 32, noah: 28, aisha: 33 } }
      ],
      sessionTopics: ["Orientation & Functions", "Limits", "Continuity", "Derivatives", "Chain Rule", "Optimization", "Antiderivatives", "Integration Techniques"]
    },
    {
      key: "physics-b",
      catalog: physicsCatalog,
      displayName: "Physics — Batch B",
      batchLabel: "Batch B",
      term: "Fall",
      year: "2026",
      scheduleLabel: "Tue / Thu • 2:00 PM • Lab 102",
      iconKey: "microscope",
      colorKey: "orange",
      status: "open",
      welcomeNote: "Mechanics and waves with weekly problem sets. Bring your lab notebook to every session.",
      tags: ["groupB", "form1", "lab"],
      lead: "marcus",
      enrolled: ["alex", "maya", "liam", "sofia", "ethan", "noah"],
      notes: [
        { title: "Chapter 6: Waves & Oscillations", sizeMB: 2.1, daysAgo: 7, body: "Wave equations, interference, and standing waves." },
        { title: "Chapter 5: Rotational Mechanics", sizeMB: 1.7, daysAgo: 14, body: "Torque, angular momentum, and rotational energy." }
      ],
      announcements: [
        { title: "Lab Notebook Check", body: "Bring your completed lab notebook to Thursday's practical session.", daysAgo: 4 }
      ],
      assessments: [
        { type: "exam", title: "Midterm Examination", maxScore: 100, weight: 40, scores: { alex: 88, maya: 90, liam: 78, sofia: 93, ethan: 82, noah: 76 } },
        { type: "quiz", title: "Quiz 2: Waves", maxScore: 50, weight: 20, scores: { alex: 42, maya: 44, liam: 36, sofia: 45, ethan: 39, noah: 35 } },
        {
          type: "assignment",
          title: "Energy Lab Report",
          maxScore: 50,
          weight: 20,
          dueDays: -12,
          instructions: "Write a concise lab report covering procedure, data table, calculations, and error analysis.",
          attachment: "Energy_Lab_Report.pdf",
          scores: { alex: 46, maya: 45, sofia: 48, ethan: 40, noah: 38 },
          submissions: [
            { student: "alex", daysAgo: 13, score: 46 },
            { student: "maya", daysAgo: 13, score: 45 },
            { student: "sofia", daysAgo: 12, score: 48 },
            { student: "ethan", daysAgo: 12, score: 40 },
            { student: "noah", daysAgo: 12, score: 38 }
          ]
        },
        {
          type: "assignment",
          title: "Physics Problem Set 2",
          maxScore: 50,
          weight: 20,
          dueDays: 4,
          instructions: "Solve the attached wave and mechanics problems. Upload one PDF with diagrams.",
          attachment: "Physics_Problem_Set_2.pdf",
          submissions: [
            { student: "alex", daysAgo: 1 },
            { student: "maya", daysAgo: 2 }
          ]
        }
      ],
      sessionTopics: ["Kinematics", "Forces & Newton's Laws", "Energy", "Momentum", "Rotation", "Waves"]
    },
    {
      key: "biology-a",
      catalog: bioCatalog,
      displayName: "Biology — Batch A",
      batchLabel: "Batch A",
      term: "Fall",
      year: "2026",
      scheduleLabel: "Mon / Fri • 10:00 AM • Lab 305",
      iconKey: "flask",
      colorKey: "emerald",
      status: "locked",
      welcomeNote: "Cell biology and genetics. Lab guides are posted before every Friday practical session.",
      tags: ["groupA", "form1", "lab"],
      lead: "priya",
      enrolled: ["alex", "maya", "sofia", "ethan", "aisha"],
      notes: [
        { title: "Cellular Respiration Guide", sizeMB: 1.9, daysAgo: 6, body: "Glycolysis, Krebs cycle, and electron transport chain summary." }
      ],
      announcements: [
        { title: "Grades Updating", body: "Student access is temporarily paused while practical scores are entered.", daysAgo: 2 }
      ],
      assessments: [
        { type: "exam", title: "Midterm Examination", maxScore: 100, weight: 40, scores: { alex: 96, maya: 94, sofia: 92, ethan: 89, aisha: 90 } },
        { type: "quiz", title: "Quiz 1: Cell Structure", maxScore: 50, weight: 20, scores: { alex: 47, maya: 45, sofia: 44, ethan: 42, aisha: 43 } },
        {
          type: "assignment",
          title: "Biology Lab Guide",
          maxScore: 40,
          weight: 40,
          dueDays: 5,
          instructions: "Read the cellular respiration guide and submit your completed lab observations before Friday.",
          attachment: "Biology_Lab_Guide.pdf"
        }
      ],
      sessionTopics: ["Cell Structure", "Membranes", "Enzymes", "Respiration", "Genetics"]
    },
    {
      key: "english-c",
      catalog: engCatalog,
      displayName: "English Literature — Batch C",
      batchLabel: "Batch C",
      term: "Fall",
      year: "2026",
      scheduleLabel: "Tue / Thu • 11:00 AM • Room 112",
      iconKey: "book",
      colorKey: "rose",
      status: "open",
      welcomeNote: "Close reading and modern literature. Essay drafts are reviewed in small workshop groups.",
      tags: ["groupC", "form1"],
      lead: "hannah",
      enrolled: ["alex", "maya", "liam", "sofia", "ethan", "lucas"],
      notes: [
        { title: "Modernism: Close Reading Notes", sizeMB: 1.2, daysAgo: 4, body: "Key techniques for close reading modernist poetry and prose." }
      ],
      announcements: [
        { title: "Essay Workshop Groups", body: "Workshop groups for the Modernism draft are posted on Thursday.", daysAgo: 3 }
      ],
      assessments: [
        {
          type: "assignment",
          title: "Close Reading Essay",
          maxScore: 100,
          weight: 30,
          dueDays: -9,
          instructions: "Write a 1,000-word close reading of one assigned passage. Use MLA formatting.",
          attachment: "Close_Reading_Essay.pdf",
          scores: { alex: 86, maya: 88, sofia: 91, ethan: 80, lucas: 84 },
          submissions: [
            { student: "alex", daysAgo: 10, score: 86 },
            { student: "maya", daysAgo: 10, score: 88 },
            { student: "sofia", daysAgo: 9, score: 91 },
            { student: "ethan", daysAgo: 9, score: 80 },
            { student: "lucas", daysAgo: 9, score: 84 }
          ]
        },
        { type: "quiz", title: "Quiz 1: Literary Terms", maxScore: 50, weight: 15, scores: { alex: 43, maya: 45, liam: 39, sofia: 44, ethan: 40, lucas: 41 } },
        {
          type: "assignment",
          title: "Essay Draft: Modernism",
          maxScore: 100,
          weight: 55,
          dueDays: 6,
          instructions: "Submit a complete first draft of your Modernism essay for workshop review.",
          attachment: "Essay_Draft_Modernism.pdf",
          submissions: [{ student: "sofia", daysAgo: 1 }]
        }
      ],
      sessionTopics: ["Introduction to Modernism", "Poetry Close Reading", "Narrative Voice", "Essay Workshop", "Revision"]
    },
    {
      key: "calculus-b",
      catalog: calcCatalog,
      displayName: "Calculus — Batch B",
      batchLabel: "Batch B",
      term: "Fall",
      year: "2026",
      scheduleLabel: "Tue / Thu • 3:00 PM • Room 206",
      iconKey: "sigma",
      colorKey: "orange",
      status: "open",
      welcomeNote: "Single-variable calculus with a focus on limits, derivatives, and applied problem solving.",
      tags: ["groupB", "form2", "honors"],
      lead: "elena",
      enrolled: ["maya", "sofia", "ethan", "noah", "lucas"],
      notes: [
        { title: "Limits & Continuity Review", sizeMB: 1.5, daysAgo: 5, body: "Worked examples for evaluating limits and checking continuity." }
      ],
      announcements: [
        { title: "Problem Set 2 Posted", body: "Problem Set 2 is posted and due next week. Start with the applied questions.", daysAgo: 2 }
      ],
      assessments: [
        { type: "exam", title: "Midterm Examination", maxScore: 100, weight: 40, scores: { maya: 91, sofia: 94, ethan: 85, noah: 80, lucas: 88 } },
        { type: "quiz", title: "Quiz 1: Limits", maxScore: 50, weight: 20, scores: { maya: 46, sofia: 47, ethan: 42, noah: 38, lucas: 43 } },
        {
          type: "assignment",
          title: "Problem Set 1",
          maxScore: 50,
          weight: 20,
          dueDays: -8,
          instructions: "Complete limits and continuity exercises from the attached problem set.",
          attachment: "Calculus_Problem_Set_1.pdf",
          scores: { maya: 45, sofia: 46, ethan: 40, noah: 37, lucas: 42 },
          submissions: [
            { student: "maya", daysAgo: 9, score: 45 },
            { student: "sofia", daysAgo: 9, score: 46 },
            { student: "ethan", daysAgo: 9, score: 40 },
            { student: "noah", daysAgo: 8, score: 37 },
            { student: "lucas", daysAgo: 8, score: 42 }
          ]
        },
        {
          type: "assignment",
          title: "Problem Set 2",
          maxScore: 50,
          weight: 20,
          dueDays: 7,
          instructions: "Solve the derivative application problems and upload your worked solutions.",
          attachment: "Calculus_Problem_Set_2.pdf",
          submissions: [
            { student: "maya", daysAgo: 1 },
            { student: "sofia", daysAgo: 1 }
          ]
        }
      ],
      sessionTopics: ["Limits", "Continuity", "Derivatives", "Chain Rule", "Applications"]
    },
    {
      key: "algebra-foundations-a",
      catalog: algCatalog,
      displayName: "Algebra Foundations — Batch A",
      batchLabel: "Batch A",
      term: "Fall",
      year: "2026",
      scheduleLabel: "Mon / Wed • 5:30 PM • Room 108",
      iconKey: "cap",
      colorKey: "emerald",
      status: "locked",
      welcomeNote: "Foundational algebra for confident problem solving. Student access is paused while grades are updated.",
      tags: ["groupA", "form1"],
      lead: "elena",
      enrolled: ["maya", "liam", "aisha", "noah", "lucas"],
      notes: [
        { title: "Linear Equations Study Guide", sizeMB: 1.3, daysAgo: 12, body: "Step-by-step methods for solving equations and inequalities." }
      ],
      announcements: [
        { title: "Grades Updating", body: "Access is paused while the latest worksheet scores are finalized.", daysAgo: 1 }
      ],
      assessments: [
        { type: "other", title: "Algebra Diagnostic", maxScore: 40, weight: 20, scores: { maya: 36, liam: 30, aisha: 33, noah: 28, lucas: 31 } },
        { type: "quiz", title: "Quiz 1: Equations", maxScore: 50, weight: 20, scores: { maya: 45, liam: 38, aisha: 42, noah: 36, lucas: 40 } },
        { type: "exam", title: "Midterm Examination", maxScore: 100, weight: 40, scores: { maya: 88, liam: 74, aisha: 84, noah: 76, lucas: 80 } },
        {
          type: "assignment",
          title: "Algebra Worksheet 1",
          maxScore: 100,
          weight: 20,
          dueDays: -6,
          instructions: "Solve all equations and factor every polynomial completely. Upload one PDF.",
          attachment: "Algebra_Worksheet_1.pdf",
          scores: { maya: 90, aisha: 85 },
          submissions: [
            { student: "maya", daysAgo: 7, score: 90 },
            { student: "aisha", daysAgo: 7, score: 85 },
            { student: "lucas", daysAgo: 6 }
          ]
        }
      ],
      sessionTopics: ["Variables & Expressions", "Linear Equations", "Inequalities", "Factoring"]
    },
    {
      key: "linear-algebra-a",
      catalog: linCatalog,
      displayName: "Linear Algebra — Batch A",
      batchLabel: "Batch A",
      term: "Fall",
      year: "2026",
      scheduleLabel: "Tue / Fri • 9:00 AM • Room 210",
      iconKey: "calculator",
      colorKey: "indigo",
      status: "open",
      welcomeNote: "Matrices, vector spaces, and eigenvalues with weekly workshops and applied exercises.",
      tags: ["groupA", "form2", "honors"],
      lead: "marcus",
      enrolled: ["maya", "sofia", "ethan", "aisha", "lucas", "noah"],
      notes: [
        { title: "Matrix Operations Workbook", sizeMB: 2.0, daysAgo: 9, body: "Practice problems for matrix multiplication, inverses, and determinants." }
      ],
      announcements: [
        { title: "Workshop Materials Ready", body: "The matrix operations workbook is posted ahead of Friday's workshop.", daysAgo: 4 }
      ],
      assessments: [
        { type: "exam", title: "Midterm Examination", maxScore: 100, weight: 40, scores: { maya: 89, sofia: 91, ethan: 84, aisha: 86, lucas: 82, noah: 77 } },
        { type: "quiz", title: "Quiz 1: Matrices", maxScore: 50, weight: 20, scores: { maya: 45, sofia: 46, ethan: 41, aisha: 42, lucas: 39, noah: 36 } },
        {
          type: "assignment",
          title: "Problem Set 1",
          maxScore: 50,
          weight: 20,
          dueDays: -7,
          instructions: "Complete the matrix operations worksheet and show supporting row-reduction work.",
          attachment: "Linear_Algebra_Problem_Set_1.pdf",
          scores: { maya: 44, sofia: 45, ethan: 39, aisha: 41, lucas: 37 },
          submissions: [
            { student: "maya", daysAgo: 8, score: 44 },
            { student: "sofia", daysAgo: 8, score: 45 },
            { student: "ethan", daysAgo: 8, score: 39 },
            { student: "aisha", daysAgo: 8, score: 41 },
            { student: "lucas", daysAgo: 7, score: 37 }
          ]
        },
        {
          type: "assignment",
          title: "Problem Set 2",
          maxScore: 50,
          weight: 20,
          dueDays: 8,
          instructions: "Solve the vector-space problems and submit your full workings.",
          attachment: "Linear_Algebra_Problem_Set_2.pdf",
          submissions: [{ student: "maya", daysAgo: 1 }]
        }
      ],
      sessionTopics: ["Systems of Equations", "Matrix Operations", "Determinants", "Vector Spaces", "Eigenvalues"]
    }
  ];

  let fileCounter = 0;
  for (const plan of plans) {
    const teacher = teachers[plan.lead];
    const [instance] = await db.insert(subjectInstances).values({
      subjectId: plan.catalog.id,
      academicYear: plan.year,
      term: plan.term,
      batchLabel: plan.batchLabel,
      displayName: plan.displayName,
      welcomeNote: plan.welcomeNote,
      iconKey: plan.iconKey,
      colorKey: plan.colorKey,
      scheduleLabel: plan.scheduleLabel,
      status: plan.status,
      createdByUserId: admin.id
    }).returning();

    if (plan.tags.length) {
      await db.insert(subjectInstanceTags).values(plan.tags.map((tag) => ({ instanceId: instance.id, tag })));
    }

    const teacherKeys: TeacherKey[] = [plan.lead, ...(plan.additionalTeachers ?? [])];
    await db.insert(instanceTeachers).values(teacherKeys.map((key) => ({
      instanceId: instance.id,
      teacherId: teachers[key].id,
      isLead: key === plan.lead
    })));

    const enrollmentRows = await db.insert(enrollments).values(plan.enrolled.map((key) => ({
      instanceId: instance.id,
      studentId: students[key].id,
      status: "active" as const
    }))).returning();
    const enrollmentByStudent = new Map<string, string>(plan.enrolled.map((key, index) => [key, enrollmentRows[index].id]));

    const registerFile = async (input: { name: string; sizeMB: number; purpose: "material" | "assignment_attachment" | "submission" }) => {
      fileCounter += 1;
      const [file] = await db.insert(storedFiles).values({
        bucket: "documents",
        objectPath: `seed/${plan.key}/${fileCounter}-${input.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`,
        originalName: input.name,
        mimeType: "application/pdf",
        sizeBytes: Math.round(input.sizeMB * 1024 * 1024),
        purpose: input.purpose,
        uploadedByUserId: teacher.id
      }).returning();
      return file;
    };

    for (const note of plan.notes) {
      const file = await registerFile({ name: `${note.title.replace(/[^a-zA-Z0-9]+/g, "_")}.pdf`, sizeMB: note.sizeMB, purpose: "material" });
      await db.insert(courseMaterials).values({
        instanceId: instance.id,
        type: "note",
        title: note.title,
        body: note.body,
        fileId: file.id,
        publishedAt: addDays(-note.daysAgo),
        createdByUserId: teacher.id
      });
    }

    const recipientIds = new Set<string>([teacher.id, ...plan.enrolled.map((key) => students[key].id)]);
    for (const announcement of plan.announcements) {
      const [row] = await db.insert(announcements).values({
        instanceId: instance.id,
        title: announcement.title,
        body: announcement.body,
        audience: "all",
        postedByUserId: teacher.id,
        createdAt: addDays(-announcement.daysAgo)
      }).returning();
      await db.insert(announcementRecipients).values(Array.from(recipientIds).map((userId) => ({
        announcementId: row.id,
        userId,
        notifiedAt: addDays(-announcement.daysAgo),
        readAt: null
      })));
    }

    const insertedAssessments: Array<{ id: string; plan: AssessmentPlan }> = [];
    for (const assessment of plan.assessments) {
      const [row] = await db.insert(assessments).values({
        instanceId: instance.id,
        type: assessment.type,
        title: assessment.title,
        maxScore: assessment.maxScore,
        createdByUserId: teacher.id,
        createdAt: addDays(-20)
      }).returning();

      if (assessment.type === "assignment" && assessment.dueDays !== undefined) {
        let attachmentFileId: string | null = null;
        if (assessment.attachment) {
          const file = await registerFile({ name: assessment.attachment, sizeMB: 1.5, purpose: "assignment_attachment" });
          attachmentFileId = file.id;
        }
        await db.insert(assignmentDetails).values({
          assessmentId: row.id,
          instructions: assessment.instructions ?? null,
          dueAt: addDays(assessment.dueDays),
          attachmentFileId,
          allowsResubmission: true
        });

        for (const submission of assessment.submissions ?? []) {
          const student = students[submission.student];
          const submittedAt = addDays(-submission.daysAgo);
          const graded = submission.score !== undefined;
          const file = await registerFile({
            name: `${assessment.title.replace(/[^a-zA-Z0-9]+/g, "_")}_${student.fullName.replace(/[^a-zA-Z0-9]+/g, "_")}.pdf`,
            sizeMB: 1.8 + (fileCounter % 4) * 0.2,
            purpose: "submission"
          });
          await db.insert(assignmentSubmissions).values({
            assessmentId: row.id,
            enrollmentId: enrollmentByStudent.get(submission.student)!,
            fileId: file.id,
            submittedAt,
            status: graded ? "graded" : submittedAt > addDays(assessment.dueDays!) ? "late" : "submitted",
            gradedAt: graded ? addDays(-Math.max(0, submission.daysAgo - 2)) : null,
            gradedByUserId: graded ? teacher.id : null
          });
        }
      }

      for (const [studentKey, score] of Object.entries(assessment.scores ?? {})) {
        const enrollmentId = enrollmentByStudent.get(studentKey as StudentKey);
        if (!enrollmentId) continue;
        await db.insert(assessmentScores).values({
          assessmentId: row.id,
          enrollmentId,
          score,
          published: true,
          gradedAt: addDays(-6),
          gradedByUserId: teacher.id
        });
      }

      insertedAssessments.push({ id: row.id, plan: assessment });
    }

    const [weightSet] = await db.insert(assessmentWeightSets).values({
      instanceId: instance.id,
      status: "published",
      submittedByUserId: teacher.id,
      submittedAt: addDays(-5)
    }).returning();
    await db.insert(assessmentWeights).values(insertedAssessments.map(({ id, plan: assessment }) => ({
      weightSetId: weightSet.id,
      assessmentId: id,
      weightBasisPoints: Math.round(assessment.weight * 100)
    })));

    const sessionCount = plan.sessionTopics.length;
    for (let s = 0; s < sessionCount; s += 1) {
      const sessionDate = dateOnly(addDays(-((sessionCount - s) * 3 + 2)));
      const [session] = await db.insert(classSessions).values({
        instanceId: instance.id,
        sessionDate,
        topic: plan.sessionTopics[s],
        notes: null,
        createdByUserId: teacher.id
      }).returning();

      await db.insert(attendanceRecords).values(plan.enrolled.map((studentKey, studentIndex) => {
        let status: "present" | "late" | "absent" = "present";
        if ((s + studentIndex) % 13 === 0) status = "absent";
        else if ((s + studentIndex * 2) % 9 === 0) status = "late";
        return {
          sessionId: session.id,
          enrollmentId: enrollmentByStudent.get(studentKey)!,
          status,
          recordedByUserId: teacher.id
        };
      }));
    }

    await db.insert(activityLogs).values([
      {
        actorUserId: teacher.id,
        instanceId: instance.id,
        action: "subject_instance.published",
        entityType: "subject_instance",
        entityId: instance.id,
        summary: `Prepared ${plan.displayName} for ${plan.term} ${plan.year}`,
        createdAt: addDays(-20)
      },
      {
        actorUserId: admin.id,
        instanceId: instance.id,
        action: "enrollments.updated",
        entityType: "subject_instance",
        entityId: instance.id,
        summary: `Confirmed ${plan.enrolled.length} active enrollments for ${plan.displayName}`,
        createdAt: addDays(-15)
      },
      {
        actorUserId: plan.enrolled[0] ? students[plan.enrolled[0]].id : teacher.id,
        instanceId: instance.id,
        action: "assessment_scores.updated",
        entityType: "assessment",
        entityId: insertedAssessments[0]?.id ?? null,
        summary: `Scores updated for ${plan.displayName}`,
        createdAt: addDays(-4)
      }
    ]);

    console.log(`Seeded ${plan.displayName} (${plan.enrolled.length} students, ${insertedAssessments.length} assessments)`);
  }

  const counts = await Promise.all([
    db.select({ count: sql<number>`count(*)::int` }).from(users),
    db.select({ count: sql<number>`count(*)::int` }).from(subjectInstances),
    db.select({ count: sql<number>`count(*)::int` }).from(enrollments),
    db.select({ count: sql<number>`count(*)::int` }).from(assessments),
    db.select({ count: sql<number>`count(*)::int` }).from(assessmentScores),
    db.select({ count: sql<number>`count(*)::int` }).from(assignmentSubmissions)
  ]);
  console.log("Seed complete:", {
    users: counts[0][0].count,
    subjectInstances: counts[1][0].count,
    enrollments: counts[2][0].count,
    assessments: counts[3][0].count,
    scores: counts[4][0].count,
    submissions: counts[5][0].count
  });
  console.log("Demo credentials:");
  console.log("  Admin:   jordan.mercer@klas.edu / KlasAdmin123!");
  console.log("  Teacher: elena.vance@klas.edu / KlasTeacher123!");
  console.log("  Student: alex.rivera@klas.edu / KlasStudent123!");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });

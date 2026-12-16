export type DemoRole = "student" | "teacher" | "admin";
export type SubjectColor = "indigo" | "orange" | "emerald" | "rose";
export type SubjectIcon =
  | "calculator"
  | "sigma"
  | "cap"
  | "book"
  | "flask"
  | "microscope"
  | "brain"
  | "code";
export type SubjectStatus = "open" | "locked";

export interface SubjectInstance {
  id: string;
  name: string;
  batch: string;
  displayName: string;
  adminBatchLabel: string;
  term: string;
  year: string;
  termName: string;
  teacher: string;
  teacherId: string;
  schedule: string;
  room: string;
  color: SubjectColor;
  icon: SubjectIcon;
  status: SubjectStatus;
  adminStatusLabel: "Open" | "Grades Updating";
  studentsCount: number;
  classAverage: number;
  assessmentsCount: number;
  welcomeNote: string;
  studentGrade?: number;
  studentLetter?: string;
  studentAttendance?: number;
}

export interface MaterialNote {
  id: string;
  subjectId: string;
  title: string;
  fileType: string;
  size: string;
  uploadedLabel: string;
}

export interface StudentAssessment {
  id: string;
  subjectId: string;
  title: string;
  category: "exam" | "assignment" | "quiz" | "diagnostic";
  weightPercent: number;
  gradedLabel: string;
  score: number;
  maxScore: number;
  percent: number;
  letter: string;
}

export interface TeacherAssessment {
  id: string;
  subjectId: string;
  title: string;
  maxScore: number;
  gradedCount: number;
  totalCount: number;
  classAverage: number;
  kind: "exam" | "quiz" | "assignment";
  scores: Record<string, number | null>;
}

export interface AttendanceLogEntry {
  id: string;
  sessionNumber: number;
  topic: string;
  dateLabel: string;
  status: "Present" | "Absent" | "Late";
}

export interface TeacherAttendanceEntry {
  studentId: string;
  status: "Present" | "Absent" | "Late";
  overallPercent: number;
  attendedLabel: string;
}

export interface AssignmentItem {
  id: string;
  subjectId: string;
  title: string;
  dueLabel: string;
  points: number;
  status: "pending" | "submitted" | "past-due";
  submittedLabel?: string;
  actionLabel: "Open" | "View";
}

export interface AssignmentDetail {
  id: string;
  subjectId: string;
  title: string;
  subjectLine: string;
  dueLine: string;
  points: number;
  statusLabel: string;
  instructions: string;
  attachmentName: string;
  attachmentMeta: string;
  attachmentOwner: string;
  attachmentSize: string;
}

export interface SubmissionEntry {
  studentId: string;
  submitted: boolean;
  submittedLabel: string;
  fileName?: string;
  fileSize?: string;
  filePages?: number;
}

export interface StudentProfile {
  id: string;
  name: string;
  firstName: string;
  initials: string;
  directoryId: string;
  form: string;
  email: string;
  overallAverage: number;
  attendanceRate: number;
  highestSubject: string;
  subjectIds: string[];
}

export interface TeacherProfile {
  id: string;
  name: string;
  shortName: string;
  greetingName: string;
  initials: string;
  department: string;
  email: string;
  status: "Active" | "Sign-in blocked";
  subjectIds: string[];
  activeSubjects: number;
  submissionsToGrade: number;
}

export interface AdminProfile {
  id: string;
  name: string;
  initials: string;
  email: string;
}

export interface DirectoryPerson {
  id: string;
  name: string;
  initials: string;
  role: "Faculty" | "Student";
  department?: string;
  directoryId?: string;
  form?: string;
  email: string;
  status: "Active" | "Sign-in blocked" | "Archived";
  assignedSubjectIds: string[];
  subjectCount: number;
}

export interface StudentActivityItem {
  id: string;
  title: string;
  subtitle: string;
  category: "materials" | "deadlines";
  tone: SubjectColor;
  icon: "file" | "flash" | "lab" | "book";
  subjectId: string;
}

export interface TeacherActivityItem {
  id: string;
  title: string;
  subtitle: string;
  tone: SubjectColor;
  icon: "clock" | "lab" | "table";
  actionLabel: string;
  actionStyle: "dark" | "light";
  target: string;
}

export interface StudentRosterPerson {
  id: string;
  name: string;
  initials: string;
  directoryId: string;
  form: string;
  email: string;
}

export const currentStudent: StudentProfile = {
  id: "alex-rivera",
  name: "Alex Rivera",
  firstName: "Alex",
  initials: "AR",
  directoryId: "STU-2041",
  form: "Form 1",
  email: "alex.rivera@klas.edu",
  overallAverage: 90.3,
  attendanceRate: 92.5,
  highestSubject: "Biology (95%)",
  subjectIds: ["math-a", "physics-b", "biology-a", "english-c"],
};

export const currentTeacher: TeacherProfile = {
  id: "elena-vance",
  name: "Dr. Elena Vance",
  shortName: "Dr. Elena Vance",
  greetingName: "Dr. Vance",
  initials: "EV",
  department: "Mathematics Dept.",
  email: "elena.vance@klas.edu",
  status: "Active",
  subjectIds: ["math-a", "calculus-b", "algebra-foundations-a"],
  activeSubjects: 3,
  submissionsToGrade: 14,
};

export const currentAdmin: AdminProfile = {
  id: "jordan-mercer",
  name: "Jordan Mercer",
  initials: "JM",
  email: "jordan.mercer@klas.edu",
};

export const subjectInstances: SubjectInstance[] = [
  {
    id: "math-a",
    name: "Mathematics",
    batch: "Batch A",
    displayName: "Mathematics — Batch A",
    adminBatchLabel: "Batch A",
    term: "Fall 2026",
    year: "2026",
    termName: "Fall",
    teacher: "Dr. Elena Vance",
    teacherId: "elena-vance",
    schedule: "Mon / Wed • 4:00 PM",
    room: "Room 204",
    color: "indigo",
    icon: "calculator",
    status: "open",
    adminStatusLabel: "Open",
    studentsCount: 24,
    classAverage: 90.5,
    assessmentsCount: 6,
    welcomeNote:
      "Core calculus and linear algebra track. Review weekly lecture notes before Wednesday problem sets.",
    studentGrade: 92,
    studentLetter: "A",
    studentAttendance: 94,
  },
  {
    id: "physics-b",
    name: "Physics",
    batch: "Batch B",
    displayName: "Physics — Batch B",
    adminBatchLabel: "Term 1",
    term: "Fall 2026",
    year: "2026",
    termName: "Fall",
    teacher: "Prof. Marcus Chen",
    teacherId: "marcus-chen",
    schedule: "Tue / Thu • 2:00 PM",
    room: "Lab 102",
    color: "orange",
    icon: "microscope",
    status: "open",
    adminStatusLabel: "Open",
    studentsCount: 18,
    classAverage: 87.2,
    assessmentsCount: 5,
    welcomeNote:
      "Mechanics and waves with weekly problem sets. Bring your lab notebook to every session.",
    studentGrade: 88,
    studentLetter: "B+",
    studentAttendance: 91,
  },
  {
    id: "biology-a",
    name: "Biology",
    batch: "Batch A",
    displayName: "Biology — Batch A",
    adminBatchLabel: "Batch A",
    term: "Fall 2026",
    year: "2026",
    termName: "Fall",
    teacher: "Dr. Priya Nair",
    teacherId: "priya-nair",
    schedule: "Mon / Fri • 10:00 AM",
    room: "Lab 305",
    color: "emerald",
    icon: "flask",
    status: "locked",
    adminStatusLabel: "Grades Updating",
    studentsCount: 21,
    classAverage: 94.1,
    assessmentsCount: 5,
    welcomeNote:
      "Cell biology and genetics. Lab guides are posted before every Friday practical session.",
    studentGrade: 95,
    studentLetter: "A+",
    studentAttendance: 96,
  },
  {
    id: "english-c",
    name: "English Literature",
    batch: "Batch C",
    displayName: "English Literature — Batch C",
    adminBatchLabel: "Batch C",
    term: "Fall 2026",
    year: "2026",
    termName: "Fall",
    teacher: "Ms. Hannah Brooks",
    teacherId: "hannah-brooks",
    schedule: "Tue / Thu • 11:00 AM",
    room: "Room 112",
    color: "rose",
    icon: "book",
    status: "open",
    adminStatusLabel: "Open",
    studentsCount: 16,
    classAverage: 86.4,
    assessmentsCount: 4,
    welcomeNote:
      "Close reading and modern literature. Essay drafts are reviewed in small workshop groups.",
    studentGrade: 86,
    studentLetter: "B",
    studentAttendance: 89,
  },
  {
    id: "calculus-b",
    name: "Calculus",
    batch: "Batch B",
    displayName: "Calculus — Batch B",
    adminBatchLabel: "Batch B",
    term: "Fall 2026",
    year: "2026",
    termName: "Fall",
    teacher: "Dr. Elena Vance",
    teacherId: "elena-vance",
    schedule: "Tue / Thu • 3:00 PM",
    room: "Room 206",
    color: "orange",
    icon: "sigma",
    status: "open",
    adminStatusLabel: "Open",
    studentsCount: 19,
    classAverage: 88.4,
    assessmentsCount: 5,
    welcomeNote:
      "Single-variable calculus with a focus on limits, derivatives, and applied problem solving.",
  },
  {
    id: "algebra-foundations-a",
    name: "Algebra Foundations",
    batch: "Batch A",
    displayName: "Algebra Foundations — Batch A",
    adminBatchLabel: "Batch A",
    term: "Fall 2026",
    year: "2026",
    termName: "Fall",
    teacher: "Dr. Elena Vance",
    teacherId: "elena-vance",
    schedule: "Mon / Wed • 5:30 PM",
    room: "Room 108",
    color: "emerald",
    icon: "cap",
    status: "locked",
    adminStatusLabel: "Open",
    studentsCount: 22,
    classAverage: 84.7,
    assessmentsCount: 4,
    welcomeNote:
      "Foundational algebra for confident problem solving. Student access is paused while grades are updated.",
  },
  {
    id: "linear-algebra-a",
    name: "Linear Algebra",
    batch: "Batch A",
    displayName: "Linear Algebra — Batch A",
    adminBatchLabel: "Batch A",
    term: "Fall 2026",
    year: "2026",
    termName: "Fall",
    teacher: "Dr. Elena Vance",
    teacherId: "elena-vance",
    schedule: "Tue / Fri • 9:00 AM",
    room: "Room 210",
    color: "indigo",
    icon: "calculator",
    status: "open",
    adminStatusLabel: "Open",
    studentsCount: 20,
    classAverage: 89.6,
    assessmentsCount: 4,
    welcomeNote:
      "Matrices, vector spaces, and eigenvalues with weekly workshops and applied exercises.",
  },
];

export const subjectMap: Record<string, SubjectInstance> = Object.fromEntries(
  subjectInstances.map((subject) => [subject.id, subject]),
);

export function getSubject(subjectId: string): SubjectInstance {
  return subjectMap[subjectId] ?? subjectMap["math-a"];
}

export const adminInstanceIds = ["math-a", "physics-b", "biology-a", "english-c"];

export const teacherAssignedSubjectIds = [
  "math-a",
  "calculus-b",
  "algebra-foundations-a",
];

export const mathNotes: MaterialNote[] = [
  {
    id: "chapter-4",
    subjectId: "math-a",
    title: "Chapter 4: Integration Techniques",
    fileType: "PDF",
    size: "2.4 MB",
    uploadedLabel: "Dec 8",
  },
  {
    id: "chapter-3",
    subjectId: "math-a",
    title: "Chapter 3: Differential Equations",
    fileType: "PDF",
    size: "1.8 MB",
    uploadedLabel: "Nov 29",
  },
];

export const notesBySubject: Record<string, MaterialNote[]> = {
  "math-a": mathNotes,
  "physics-b": [
    {
      id: "physics-waves-notes",
      subjectId: "physics-b",
      title: "Chapter 6: Waves & Oscillations",
      fileType: "PDF",
      size: "2.1 MB",
      uploadedLabel: "Dec 7",
    },
    {
      id: "physics-mechanics-notes",
      subjectId: "physics-b",
      title: "Chapter 5: Rotational Mechanics",
      fileType: "PDF",
      size: "1.7 MB",
      uploadedLabel: "Nov 24",
    },
  ],
  "biology-a": [
    {
      id: "biology-respiration-notes",
      subjectId: "biology-a",
      title: "Cellular Respiration Guide",
      fileType: "PDF",
      size: "1.9 MB",
      uploadedLabel: "Dec 6",
    },
  ],
  "english-c": [
    {
      id: "english-modernism-notes",
      subjectId: "english-c",
      title: "Modernism: Close Reading Notes",
      fileType: "PDF",
      size: "1.2 MB",
      uploadedLabel: "Dec 4",
    },
  ],
};

export const studentAssessmentsBySubject: Record<string, StudentAssessment[]> = {
  "math-a": [
    {
      id: "midterm-examination",
      subjectId: "math-a",
      title: "Midterm Examination",
      category: "exam",
      weightPercent: 40,
      gradedLabel: "Graded Nov 20",
      score: 92,
      maxScore: 100,
      percent: 92,
      letter: "A",
    },
    {
      id: "integration-problem-set-1",
      subjectId: "math-a",
      title: "Integration Problem Set 1",
      category: "assignment",
      weightPercent: 15,
      gradedLabel: "Graded Dec 2",
      score: 48,
      maxScore: 50,
      percent: 96,
      letter: "A",
    },
    {
      id: "quiz-3",
      subjectId: "math-a",
      title: "Quiz 3: Derivatives",
      category: "quiz",
      weightPercent: 15,
      gradedLabel: "Graded Nov 12",
      score: 46,
      maxScore: 50,
      percent: 92,
      letter: "A-",
    },
    {
      id: "quiz-2",
      subjectId: "math-a",
      title: "Quiz 2: Limits & Continuity",
      category: "quiz",
      weightPercent: 15,
      gradedLabel: "Graded Oct 28",
      score: 44,
      maxScore: 50,
      percent: 88,
      letter: "B+",
    },
    {
      id: "algebra-diagnostic",
      subjectId: "math-a",
      title: "Algebra Diagnostic",
      category: "diagnostic",
      weightPercent: 15,
      gradedLabel: "Graded Oct 10",
      score: 35,
      maxScore: 40,
      percent: 87.5,
      letter: "B+",
    },
  ],
  "physics-b": [
    {
      id: "physics-midterm",
      subjectId: "physics-b",
      title: "Midterm Examination",
      category: "exam",
      weightPercent: 40,
      gradedLabel: "Graded Nov 18",
      score: 88,
      maxScore: 100,
      percent: 88,
      letter: "B+",
    },
    {
      id: "physics-quiz-2",
      subjectId: "physics-b",
      title: "Quiz 2: Waves",
      category: "quiz",
      weightPercent: 20,
      gradedLabel: "Graded Nov 6",
      score: 42,
      maxScore: 50,
      percent: 84,
      letter: "B",
    },
    {
      id: "physics-lab-report",
      subjectId: "physics-b",
      title: "Energy Lab Report",
      category: "assignment",
      weightPercent: 20,
      gradedLabel: "Graded Oct 30",
      score: 46,
      maxScore: 50,
      percent: 92,
      letter: "A-",
    },
  ],
  "biology-a": [
    {
      id: "biology-midterm",
      subjectId: "biology-a",
      title: "Midterm Examination",
      category: "exam",
      weightPercent: 40,
      gradedLabel: "Graded Nov 21",
      score: 96,
      maxScore: 100,
      percent: 96,
      letter: "A+",
    },
    {
      id: "biology-quiz-1",
      subjectId: "biology-a",
      title: "Quiz 1: Cell Structure",
      category: "quiz",
      weightPercent: 20,
      gradedLabel: "Graded Nov 3",
      score: 47,
      maxScore: 50,
      percent: 94,
      letter: "A",
    },
  ],
  "english-c": [
    {
      id: "english-essay",
      subjectId: "english-c",
      title: "Close Reading Essay",
      category: "assignment",
      weightPercent: 30,
      gradedLabel: "Graded Nov 25",
      score: 86,
      maxScore: 100,
      percent: 86,
      letter: "B",
    },
    {
      id: "english-quiz-1",
      subjectId: "english-c",
      title: "Quiz 1: Literary Terms",
      category: "quiz",
      weightPercent: 15,
      gradedLabel: "Graded Oct 18",
      score: 43,
      maxScore: 50,
      percent: 86,
      letter: "B",
    },
  ],
};

export const mathAttendanceSessions: AttendanceLogEntry[] = [
  {
    id: "session-18",
    sessionNumber: 18,
    topic: "Integration Techniques",
    dateLabel: "Mon, Dec 8 • 4:00 PM",
    status: "Present",
  },
  {
    id: "session-17",
    sessionNumber: 17,
    topic: "Definite Integrals",
    dateLabel: "Wed, Dec 3 • 4:00 PM",
    status: "Present",
  },
  {
    id: "session-16",
    sessionNumber: 16,
    topic: "Antiderivatives",
    dateLabel: "Mon, Dec 1 • 4:00 PM",
    status: "Present",
  },
  {
    id: "session-15",
    sessionNumber: 15,
    topic: "Optimization Problems",
    dateLabel: "Wed, Nov 26 • 4:00 PM",
    status: "Absent",
  },
  {
    id: "session-14",
    sessionNumber: 14,
    topic: "Related Rates",
    dateLabel: "Mon, Nov 24 • 4:00 PM",
    status: "Present",
  },
];

export const attendanceBySubject: Record<string, AttendanceLogEntry[]> = {
  "math-a": mathAttendanceSessions,
};

export const mathAssignments: AssignmentItem[] = [
  {
    id: "worksheet-4",
    subjectId: "math-a",
    title: "Calculus Worksheet 4",
    dueLabel: "Due Dec 18",
    points: 100,
    status: "pending",
    actionLabel: "Open",
  },
  {
    id: "practice-set",
    subjectId: "math-a",
    title: "Integration Practice Set",
    dueLabel: "Due Dec 15",
    points: 50,
    status: "pending",
    actionLabel: "Open",
  },
  {
    id: "algebra-worksheet-1",
    subjectId: "math-a",
    title: "Algebra Worksheet 1",
    dueLabel: "Dec 8",
    submittedLabel: "Submitted Dec 8",
    points: 100,
    status: "submitted",
    actionLabel: "View",
  },
  {
    id: "limits-lab",
    subjectId: "math-a",
    title: "Limits & Continuity Lab",
    dueLabel: "Due Dec 2",
    points: 50,
    status: "past-due",
    actionLabel: "View",
  },
];

export const assignmentsBySubject: Record<string, AssignmentItem[]> = {
  "math-a": mathAssignments,
  "physics-b": [
    {
      id: "physics-problem-set-2",
      subjectId: "physics-b",
      title: "Physics Problem Set 2",
      dueLabel: "Due Dec 18",
      points: 50,
      status: "pending",
      actionLabel: "Open",
    },
    {
      id: "physics-waves-lab",
      subjectId: "physics-b",
      title: "Waves Lab Report",
      dueLabel: "Dec 9",
      submittedLabel: "Submitted Dec 9",
      points: 100,
      status: "submitted",
      actionLabel: "View",
    },
  ],
  "biology-a": [
    {
      id: "biology-lab-guide",
      subjectId: "biology-a",
      title: "Biology Lab Guide",
      dueLabel: "Due Dec 19",
      points: 40,
      status: "pending",
      actionLabel: "Open",
    },
  ],
  "english-c": [
    {
      id: "english-essay-draft",
      subjectId: "english-c",
      title: "Essay Draft: Modernism",
      dueLabel: "Due Dec 21",
      points: 100,
      status: "pending",
      actionLabel: "Open",
    },
  ],
};

export const allAssignments: AssignmentItem[] = Object.values(
  assignmentsBySubject,
).flat();

export function getAssignments(subjectId: string): AssignmentItem[] {
  return assignmentsBySubject[subjectId] ?? [];
}

export function getAssignment(assignmentId: string): AssignmentItem | undefined {
  return allAssignments.find((item) => item.id === assignmentId);
}

export function getAssignmentDetail(assignmentId: string): AssignmentDetail {
  const assignment = getAssignment(assignmentId) ?? mathAssignments[0];
  const subject = getSubject(assignment.subjectId);
  const isWorksheet4 = assignment.id === "worksheet-4";
  return {
    id: assignment.id,
    subjectId: assignment.subjectId,
    title: assignment.title,
    subjectLine: subject.displayName,
    dueLine: `${assignment.dueLabel} • ${assignment.points} pts`,
    points: assignment.points,
    statusLabel:
      assignment.status === "submitted" ? "Submitted" : "Pending",
    instructions: isWorksheet4
      ? "Complete problems 1–12 covering integration by parts and trigonometric substitution. Show all intermediate steps clearly and upload your solutions as a single PDF."
      : "Review the lesson notes, complete every question in the attached worksheet, and upload one clear PDF with your worked solutions.",
    attachmentName: isWorksheet4
      ? "Calculus_Worksheet_4.pdf"
      : `${assignment.title.replace(/\s+/g, "_")}.pdf`,
    attachmentMeta: isWorksheet4 ? "1.6 MB" : "1.4 MB",
    attachmentOwner: subject.teacher,
    attachmentSize: isWorksheet4 ? "1.6 MB" : "1.4 MB",
  };
}

export const teacherAssessments: TeacherAssessment[] = [
  {
    id: "midterm-examination",
    subjectId: "math-a",
    title: "Midterm Examination",
    maxScore: 100,
    gradedCount: 24,
    totalCount: 24,
    classAverage: 90,
    kind: "exam",
    scores: {
      "alex-rivera": 92,
      "maya-patel": 96,
      "liam-oconnor": 84,
      "sofia-chen": 90,
      "ethan-brooks": 88,
    },
  },
  {
    id: "quiz-3",
    subjectId: "math-a",
    title: "Quiz 3: Derivatives",
    maxScore: 50,
    gradedCount: 24,
    totalCount: 24,
    classAverage: 89.6,
    kind: "quiz",
    scores: {
      "alex-rivera": 46,
      "maya-patel": 48,
      "liam-oconnor": 41,
      "sofia-chen": 45,
      "ethan-brooks": 42,
    },
  },
  {
    id: "worksheet-4",
    subjectId: "math-a",
    title: "Calculus Worksheet 4",
    maxScore: 100,
    gradedCount: 18,
    totalCount: 24,
    classAverage: 86.8,
    kind: "assignment",
    scores: {
      "alex-rivera": 88,
      "maya-patel": null,
      "liam-oconnor": 79,
      "sofia-chen": 92,
      "ethan-brooks": null,
    },
  },
];

export const teacherAttendanceRoster: TeacherAttendanceEntry[] = [
  {
    studentId: "alex-rivera",
    status: "Present",
    overallPercent: 94,
    attendedLabel: "17/18",
  },
  {
    studentId: "maya-patel",
    status: "Present",
    overallPercent: 97,
    attendedLabel: "18/18",
  },
  {
    studentId: "liam-oconnor",
    status: "Late",
    overallPercent: 88,
    attendedLabel: "16/18",
  },
  {
    studentId: "sofia-chen",
    status: "Present",
    overallPercent: 94,
    attendedLabel: "17/18",
  },
  {
    studentId: "ethan-brooks",
    status: "Absent",
    overallPercent: 83,
    attendedLabel: "15/18",
  },
];

export const submissionRoster: Record<string, SubmissionEntry[]> = {
  "algebra-worksheet-1": [
    {
      studentId: "alex-rivera",
      submitted: true,
      submittedLabel: "Submitted Dec 8 • 4:15 PM",
      fileName: "Algebra_Worksheet_1_Alex_Rivera.pdf",
      fileSize: "2.4 MB",
      filePages: 3,
    },
    {
      studentId: "maya-patel",
      submitted: true,
      submittedLabel: "Submitted Dec 8 • 2:40 PM",
      fileName: "Algebra_Worksheet_1_Maya_Patel.pdf",
      fileSize: "2.1 MB",
      filePages: 3,
    },
    {
      studentId: "liam-oconnor",
      submitted: false,
      submittedLabel: "Not submitted yet",
    },
    {
      studentId: "sofia-chen",
      submitted: true,
      submittedLabel: "Submitted Dec 7 • 9:05 PM",
      fileName: "Algebra_Worksheet_1_Sofia_Chen.pdf",
      fileSize: "2.7 MB",
      filePages: 4,
    },
    {
      studentId: "ethan-brooks",
      submitted: false,
      submittedLabel: "Not submitted yet",
    },
  ],
  "worksheet-4": [
    {
      studentId: "alex-rivera",
      submitted: true,
      submittedLabel: "Submitted Dec 16 • 4:15 PM",
      fileName: "Calculus_Worksheet_4_Alex_Rivera.pdf",
      fileSize: "2.4 MB",
      filePages: 3,
    },
    {
      studentId: "maya-patel",
      submitted: true,
      submittedLabel: "Submitted Dec 16 • 2:40 PM",
      fileName: "Calculus_Worksheet_4_Maya_Patel.pdf",
      fileSize: "2.1 MB",
      filePages: 3,
    },
    {
      studentId: "liam-oconnor",
      submitted: false,
      submittedLabel: "Not submitted yet",
    },
    {
      studentId: "sofia-chen",
      submitted: true,
      submittedLabel: "Submitted Dec 15 • 9:05 PM",
      fileName: "Calculus_Worksheet_4_Sofia_Chen.pdf",
      fileSize: "2.7 MB",
      filePages: 4,
    },
    {
      studentId: "ethan-brooks",
      submitted: false,
      submittedLabel: "Not submitted yet",
    },
  ],
};

export function getSubmissions(assignmentId: string): SubmissionEntry[] {
  return submissionRoster[assignmentId] ?? submissionRoster["algebra-worksheet-1"];
}

export const teacherMaterials = [
  {
    id: "mat-chapter-4",
    title: "Chapter 4: Integration Techniques",
    meta: "Notes • PDF 2.4 MB • Dec 8",
    type: "notes" as const,
    actionLabel: "Edit",
    tone: "indigo" as SubjectColor,
  },
  {
    id: "mat-worksheet-4",
    title: "Calculus Worksheet 4",
    meta: "Assignment • Due Dec 18 • 18/24 submitted",
    type: "assignment" as const,
    actionLabel: "Review",
    tone: "orange" as SubjectColor,
    assignmentId: "worksheet-4",
  },
  {
    id: "mat-term-review",
    title: "Term 2 Exam Review Session",
    meta: "Announcement • Posted Dec 6",
    type: "announcement" as const,
    actionLabel: "Edit",
    tone: "emerald" as SubjectColor,
  },
];

export const teacherHomeActivity: TeacherActivityItem[] = [
  {
    id: "activity-deadline",
    title: "Assignment deadline in 3 days",
    subtitle: "Algebra Worksheet 1 • 18/24 submitted",
    tone: "indigo",
    icon: "clock",
    actionLabel: "Open",
    actionStyle: "dark",
    target: "/teacher/submissions/math-a/algebra-worksheet-1",
  },
  {
    id: "activity-biology",
    title: "12 students submitted",
    subtitle: "Biology Lab Report • Ready to grade",
    tone: "emerald",
    icon: "lab",
    actionLabel: "Grade",
    actionStyle: "dark",
    target: "/teacher/grade-select/math-a",
  },
  {
    id: "activity-midterm",
    title: "Midterm scores published",
    subtitle: "Mathematics — Batch A • 24 students",
    tone: "indigo",
    icon: "table",
    actionLabel: "View",
    actionStyle: "light",
    target: "/teacher/subject/math-a/grades",
  },
];

export const studentHomeActivities: StudentActivityItem[] = [
  {
    id: "student-activity-material",
    title: "New material in Mathematics",
    subtitle: "Chapter 4 Notes • Dr. Elena Vance",
    category: "materials",
    tone: "indigo",
    icon: "file",
    subjectId: "math-a",
  },
  {
    id: "student-activity-physics",
    title: "Physics Problem Set 2",
    subtitle: "Due Friday, Dec 18 • Prof. Marcus Chen",
    category: "deadlines",
    tone: "orange",
    icon: "flash",
    subjectId: "physics-b",
  },
  {
    id: "student-activity-biology",
    title: "Biology Lab Guide",
    subtitle: "Cellular Respiration • Dr. Priya Nair",
    category: "materials",
    tone: "emerald",
    icon: "lab",
    subjectId: "biology-a",
  },
  {
    id: "student-activity-english",
    title: "Essay Draft: Modernism",
    subtitle: "Due Monday, Dec 21 • Ms. Hannah Brooks",
    category: "deadlines",
    tone: "rose",
    icon: "book",
    subjectId: "english-c",
  },
];

export const directoryPeople: DirectoryPerson[] = [
  {
    id: "elena-vance",
    name: "Dr. Elena Vance",
    initials: "EV",
    role: "Faculty",
    department: "Mathematics Dept.",
    email: "elena.vance@klas.edu",
    status: "Active",
    assignedSubjectIds: ["math-a", "calculus-b", "algebra-foundations-a"],
    subjectCount: 3,
  },
  {
    id: "marcus-chen",
    name: "Prof. Marcus Chen",
    initials: "MC",
    role: "Faculty",
    department: "Physics Dept.",
    email: "marcus.chen@klas.edu",
    status: "Active",
    assignedSubjectIds: ["physics-b", "linear-algebra-a"],
    subjectCount: 2,
  },
  {
    id: "priya-nair",
    name: "Dr. Priya Nair",
    initials: "PN",
    role: "Faculty",
    department: "Biology Dept.",
    email: "priya.nair@klas.edu",
    status: "Sign-in blocked",
    assignedSubjectIds: ["biology-a"],
    subjectCount: 1,
  },
  {
    id: "hannah-brooks",
    name: "Ms. Hannah Brooks",
    initials: "HB",
    role: "Faculty",
    department: "English Literature Dept.",
    email: "hannah.brooks@klas.edu",
    status: "Archived",
    assignedSubjectIds: [],
    subjectCount: 0,
  },
  {
    id: "alex-rivera",
    name: "Alex Rivera",
    initials: "AR",
    role: "Student",
    directoryId: "STU-2041",
    form: "Form 1",
    email: "alex.rivera@klas.edu",
    status: "Active",
    assignedSubjectIds: ["math-a", "physics-b", "biology-a", "english-c"],
    subjectCount: 4,
  },
  {
    id: "maya-patel",
    name: "Maya Patel",
    initials: "MP",
    role: "Student",
    directoryId: "STU-2044",
    form: "Form 1",
    email: "maya.patel@klas.edu",
    status: "Active",
    assignedSubjectIds: ["math-a", "physics-b", "biology-a", "english-c"],
    subjectCount: 4,
  },
  {
    id: "liam-oconnor",
    name: "Liam O'Connor",
    initials: "LO",
    role: "Student",
    directoryId: "STU-2052",
    form: "Form 1",
    email: "liam.oconnor@klas.edu",
    status: "Sign-in blocked",
    assignedSubjectIds: ["math-a", "physics-b", "english-c"],
    subjectCount: 3,
  },
  {
    id: "sofia-chen",
    name: "Sofia Chen",
    initials: "SC",
    role: "Student",
    directoryId: "STU-2074",
    form: "Form 2",
    email: "sofia.chen@klas.edu",
    status: "Active",
    assignedSubjectIds: ["math-a", "physics-b", "biology-a", "english-c"],
    subjectCount: 4,
  },
];

export const facultyDirectory: DirectoryPerson[] = [
  ...directoryPeople.filter((person) => person.role === "Faculty"),
  {
    id: "david-kim",
    name: "Mr. David Kim",
    initials: "DK",
    role: "Faculty",
    department: "Computer Science Dept.",
    email: "david.kim@klas.edu",
    status: "Active",
    assignedSubjectIds: [],
    subjectCount: 0,
  },
];

export const studentDirectory: StudentRosterPerson[] = [
  {
    id: "alex-rivera",
    name: "Alex Rivera",
    initials: "AR",
    directoryId: "STU-2041",
    form: "Form 1",
    email: "alex.rivera@klas.edu",
  },
  {
    id: "maya-patel",
    name: "Maya Patel",
    initials: "MP",
    directoryId: "STU-2044",
    form: "Form 1",
    email: "maya.patel@klas.edu",
  },
  {
    id: "liam-oconnor",
    name: "Liam O'Connor",
    initials: "LO",
    directoryId: "STU-2052",
    form: "Form 1",
    email: "liam.oconnor@klas.edu",
  },
  {
    id: "ethan-brooks",
    name: "Ethan Brooks",
    initials: "EB",
    directoryId: "STU-2068",
    form: "Form 2",
    email: "ethan.brooks@klas.edu",
  },
  {
    id: "sofia-chen",
    name: "Sofia Chen",
    initials: "SC",
    directoryId: "STU-2074",
    form: "Form 2",
    email: "sofia.chen@klas.edu",
  },
];

export const mathClassRoster: StudentRosterPerson[] = studentDirectory;

export function getRosterStudent(studentId: string): StudentRosterPerson {
  return (
    studentDirectory.find((student) => student.id === studentId) ??
    studentDirectory[0]
  );
}

export function getDirectoryPerson(personId: string): DirectoryPerson {
  return (
    [...directoryPeople, ...facultyDirectory].find(
      (person) => person.id === personId,
    ) ?? directoryPeople[0]
  );
}

export function letterForScore(score: number, maxScore: number): string {
  if (maxScore <= 0) return "–";
  const percent = (score / maxScore) * 100;
  if (percent >= 97) return "A+";
  if (percent >= 93) return "A";
  if (percent >= 90) return "A-";
  if (percent >= 87) return "B+";
  if (percent >= 83) return "B";
  if (percent >= 80) return "B-";
  if (percent >= 75) return "C+";
  if (percent >= 70) return "C";
  return "D";
}

export const subjectIconChoices: SubjectIcon[] = [
  "calculator",
  "sigma",
  "cap",
  "book",
  "flask",
  "microscope",
  "brain",
  "code",
];

export const subjectColorChoices: Array<{
  value: SubjectColor;
  label: string;
  hex: string;
}> = [
  { value: "indigo", label: "Indigo", hex: "#4F46E5" },
  { value: "orange", label: "Orange", hex: "#F97316" },
  { value: "emerald", label: "Emerald", hex: "#10B981" },
  { value: "rose", label: "Rose", hex: "#F43F5E" },
];

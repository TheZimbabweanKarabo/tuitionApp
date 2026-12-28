export type DemoRole = "student" | "teacher" | "admin";
export type AccountRole = DemoRole;
export type AccountStatus = "active" | "closed" | "archived";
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

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: AccountRole;
  status: AccountStatus;
  initials: string;
}

export interface LoginResponse {
  user: Omit<AuthUser, "initials">;
  accessToken: string;
  refreshToken: string;
}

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
  dueAt: string;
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

export type DueCountdownStatus = "upcoming" | "due" | "overdue" | "unavailable";

export interface DueCountdownValue {
  label: string;
  status: DueCountdownStatus;
}

function formatClockDuration(totalSeconds: number) {
  const days = Math.floor(totalSeconds / 86_400);
  const hours = Math.floor((totalSeconds % 86_400) / 3_600);
  const minutes = Math.floor((totalSeconds % 3_600) / 60);
  const seconds = totalSeconds % 60;
  const clock = [hours, minutes, seconds]
    .map((part) => String(part).padStart(2, "0"))
    .join(":");

  return days ? `${days}d ${clock}` : clock;
}

export function getDueCountdown(dueAt: string, now = Date.now()): DueCountdownValue {
  const dueTime = Date.parse(dueAt);
  if (!Number.isFinite(dueTime)) {
    return { label: "Due date unavailable", status: "unavailable" };
  }

  const difference = dueTime - now;
  if (difference > 0) {
    return {
      label: `Due in ${formatClockDuration(Math.ceil(difference / 1_000))}`,
      status: "upcoming",
    };
  }

  const elapsedSeconds = Math.floor(Math.abs(difference) / 1_000);
  if (elapsedSeconds === 0) return { label: "Due now", status: "due" };

  return {
    label: `Overdue by ${formatClockDuration(elapsedSeconds)}`,
    status: "overdue",
  };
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

export interface TeacherMaterial {
  id: string;
  title: string;
  meta: string;
  type: "notes" | "assignment" | "announcement";
  actionLabel: string;
  tone: SubjectColor;
  assignmentId?: string;
}

export interface AttendanceSummary {
  totalSessions: number;
  present: number;
  late: number;
  absent: number;
  attendedSessions: number;
  percent: number;
}

export interface AttendanceSessionInfo {
  id: string;
  date: string;
  sessionNumber: number;
  topic: string;
}

export interface EnrollmentRef {
  id: string;
  studentId: string;
}

export interface WorkspaceSnapshot {
  account: AuthUser;
  student: StudentProfile | null;
  teacher: TeacherProfile | null;
  admin: AdminProfile | null;
  subjects: SubjectInstance[];
  adminInstanceIds: string[];
  teacherAssignedSubjectIds: string[];
  notesBySubject: Record<string, MaterialNote[]>;
  studentAssessmentsBySubject: Record<string, StudentAssessment[]>;
  attendanceBySubject: Record<string, AttendanceLogEntry[]>;
  attendanceSummaryBySubject: Record<string, AttendanceSummary>;
  attendanceSessionBySubject: Record<string, AttendanceSessionInfo>;
  assignmentsBySubject: Record<string, AssignmentItem[]>;
  allAssignments: AssignmentItem[];
  assignmentDetails: Record<string, AssignmentDetail>;
  teacherAssessments: TeacherAssessment[];
  teacherAttendanceBySubject: Record<string, TeacherAttendanceEntry[]>;
  teacherMaterialsBySubject: Record<string, TeacherMaterial[]>;
  teacherHomeActivity: TeacherActivityItem[];
  studentHomeActivities: StudentActivityItem[];
  submissionRoster: Record<string, SubmissionEntry[]>;
  directoryPeople: DirectoryPerson[];
  facultyDirectory: DirectoryPerson[];
  studentDirectory: StudentRosterPerson[];
  studentRosterBySubject: Record<string, StudentRosterPerson[]>;
  enrollmentsBySubject: Record<string, EnrollmentRef[]>;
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
  "code"
];

export const subjectColorChoices: Array<{
  value: SubjectColor;
  label: string;
  hex: string;
}> = [
  { value: "indigo", label: "Indigo", hex: "#4F46E5" },
  { value: "orange", label: "Orange", hex: "#F97316" },
  { value: "emerald", label: "Emerald", hex: "#10B981" },
  { value: "rose", label: "Rose", hex: "#F43F5E" }
];

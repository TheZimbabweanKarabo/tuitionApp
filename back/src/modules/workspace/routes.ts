import { Router } from "express";
import { db } from "../../db/index.js";
import {
  adminProfiles,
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
} from "../../db/schema/index.js";
import { asyncHandler } from "../../lib/async-handler.js";
import { requireAuth } from "../../middleware/auth.js";
import type {
  AdminProfile,
  AnnouncementItem,
  AttendanceLogEntry,
  AttendanceSessionInfo,
  AttendanceSummary,
  DirectoryPerson,
  EnrollmentRef,
  MaterialNote,
  StudentActivityItem,
  StudentAssessment,
  StudentProfile,
  StudentRosterPerson,
  SubjectColor,
  SubjectIcon,
  SubjectInstance,
  SubmissionEntry,
  TeacherActivityItem,
  TeacherAssessment,
  TeacherMaterial,
  TeacherProfile,
  WorkspaceSnapshot,
  AssignmentDetail,
  AssignmentItem
} from "@tuition/shared";

export const workspaceRouter = Router();
workspaceRouter.use(requireAuth);

const COLORS: SubjectColor[] = ["indigo", "orange", "emerald", "rose"];
const ICONS: SubjectIcon[] = ["calculator", "sigma", "cap", "book", "flask", "microscope", "brain", "code"];
const DAY = 24 * 60 * 60 * 1000;

const shortDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const weekdayDate = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
const timeFormat = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: "UTC" });

function initials(name: string) {
  const tokens = name.replace(/^(Dr\.|Prof\.|Ms\.|Mr\.|Mrs\.)\s+/i, "").split(/\s+/).filter(Boolean);
  if (!tokens.length) return "K";
  return `${tokens[0][0] ?? ""}${tokens.length > 1 ? tokens[tokens.length - 1][0] : ""}`.toUpperCase();
}

function fullNameParts(name: string) {
  const tokens = name.split(/\s+/).filter(Boolean);
  return { first: tokens[0] ?? name, last: tokens[tokens.length - 1] ?? name };
}

function greetingName(name: string) {
  const match = name.match(/^(Dr\.|Prof\.|Ms\.|Mr\.|Mrs\.)\s+/i);
  const { last } = fullNameParts(name);
  return match ? `${match[1]} ${last}` : last;
}

function formatSize(bytes: number | null | undefined) {
  if (!bytes || bytes <= 0) return "1.4 MB";
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function formatShortDate(value: Date | string | null | undefined) {
  if (!value) return "—";
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : shortDate.format(date);
}

function formatWeekdayDate(value: Date | string, time?: string) {
  const date = value instanceof Date ? value : new Date(value);
  const base = `${weekdayDate.format(date)} • ${time ?? timeFormat.format(date)}`;
  return base;
}

function letterForScore(score: number, maxScore = 100) {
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

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function statusLabel(status: "active" | "closed" | "archived"): DirectoryPerson["status"] {
  if (status === "archived") return "Archived";
  if (status === "closed") return "Sign-in blocked";
  return "Active";
}

function parseSchedule(scheduleLabel: string | null) {
  if (!scheduleLabel) return { schedule: "Schedule to be announced", room: "Room TBA", time: "" };
  const parts = scheduleLabel.split("•").map((part) => part.trim()).filter(Boolean);
  let room = "Room TBA";
  if (parts.length > 1 && /^(room|lab|hall|studio|online)/i.test(parts[parts.length - 1])) {
    room = parts.pop()!;
  }
  const schedule = parts.join(" • ") || scheduleLabel;
  const timeMatch = scheduleLabel.match(/(\d{1,2}:\d{2}\s*[AP]M)/i);
  return { schedule, room, time: timeMatch?.[1]?.toUpperCase() ?? "" };
}

function sortAssessments<T extends { type: string; title: string; createdAt: Date }>(rows: T[]) {
  const order: Record<string, number> = { exam: 0, quiz: 1, assignment: 2, other: 3 };
  return [...rows].sort((a, b) => {
    const typeDiff = (order[a.type] ?? 9) - (order[b.type] ?? 9);
    if (typeDiff !== 0) return typeDiff;
    const timeDiff = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    if (timeDiff !== 0) return timeDiff;
    return a.title.localeCompare(b.title);
  });
}

type EnrollmentRow = typeof enrollments.$inferSelect;
type SessionRow = typeof classSessions.$inferSelect;
type RecordRow = typeof attendanceRecords.$inferSelect;
type AssessmentRow = typeof assessments.$inferSelect;
type SubmissionRow = typeof assignmentSubmissions.$inferSelect;
type ScoreRow = typeof assessmentScores.$inferSelect;

function attendanceSummary(sessions: SessionRow[], records: RecordRow[], enrollmentId: string): AttendanceSummary {
  const sessionIds = new Set(sessions.map((session) => session.id));
  const mine = records.filter((record) => record.enrollmentId === enrollmentId && sessionIds.has(record.sessionId));
  const present = mine.filter((record) => record.status === "present").length;
  const late = mine.filter((record) => record.status === "late").length;
  const absent = mine.filter((record) => record.status === "absent").length;
  const excused = mine.filter((record) => record.status === "excused").length;
  const counted = present + late + absent;
  const percent = counted ? Math.round(((present + late * 0.5) / counted) * 1000) / 10 : 0;
  return { totalSessions: mine.length, present, late, absent, excused, attendedSessions: present + late, percent };
}

workspaceRouter.get("/", asyncHandler(async (req, res) => {
  const auth = req.auth!;

  const [
    allUsers,
    allDepartments,
    allAdminProfiles,
    allTeacherProfiles,
    allStudentProfiles,
    allCatalog,
    allInstances,
    allTags,
    allInstanceTeachers,
    allEnrollments,
    allFiles,
    allMaterials,
    allAssessments,
    allAssignmentDetails,
    allWeightSets,
    allWeights,
    allSubmissions,
    allScores,
    allSessions,
    allRecords,
    allAnnouncements
  ] = await Promise.all([
    db.select().from(users),
    db.select().from(departments),
    db.select().from(adminProfiles),
    db.select().from(teacherProfiles),
    db.select().from(studentProfiles),
    db.select().from(subjectCatalog),
    db.select().from(subjectInstances),
    db.select().from(subjectInstanceTags),
    db.select().from(instanceTeachers),
    db.select().from(enrollments),
    db.select().from(storedFiles),
    db.select().from(courseMaterials),
    db.select().from(assessments),
    db.select().from(assignmentDetails),
    db.select().from(assessmentWeightSets),
    db.select().from(assessmentWeights),
    db.select().from(assignmentSubmissions),
    db.select().from(assessmentScores),
    db.select().from(classSessions),
    db.select().from(attendanceRecords),
    db.select().from(announcements)
  ]);

  const userById = new Map(allUsers.map((user) => [user.id, user]));
  const profileByUserId = new Map(allStudentProfiles.map((profile) => [profile.userId, profile]));
  const teacherProfileByUserId = new Map(allTeacherProfiles.map((profile) => [profile.userId, profile]));
  const departmentById = new Map(allDepartments.map((department) => [department.id, department]));
  const catalogById = new Map(allCatalog.map((subject) => [subject.id, subject]));
  const fileById = new Map(allFiles.map((file) => [file.id, file]));
  const tagByInstance = new Map<string, string[]>();
  for (const tag of allTags) {
    const list = tagByInstance.get(tag.instanceId) ?? [];
    list.push(tag.tag);
    tagByInstance.set(tag.instanceId, list);
  }

  const teachersByInstance = new Map<string, Array<{ teacherId: string; isLead: boolean }>>();
  for (const row of allInstanceTeachers) {
    const list = teachersByInstance.get(row.instanceId) ?? [];
    list.push({ teacherId: row.teacherId, isLead: row.isLead });
    teachersByInstance.set(row.instanceId, list);
  }

  const enrollmentsByInstanceAll = new Map<string, EnrollmentRow[]>();
  for (const enrollment of allEnrollments) {
    if (enrollment.status !== "active") continue;
    const list = enrollmentsByInstanceAll.get(enrollment.instanceId) ?? [];
    list.push(enrollment);
    list.sort((a, b) => {
      const da = profileByUserId.get(a.studentId)?.directoryId ?? "";
      const db = profileByUserId.get(b.studentId)?.directoryId ?? "";
      return da.localeCompare(db);
    });
    enrollmentsByInstanceAll.set(enrollment.instanceId, list);
  }

  const accessibleInstanceIds = new Set<string>();
  if (auth.role === "admin") {
    for (const instance of allInstances) accessibleInstanceIds.add(instance.id);
  } else if (auth.role === "teacher") {
    for (const row of allInstanceTeachers) {
      if (row.teacherId === auth.id) accessibleInstanceIds.add(row.instanceId);
    }
  } else {
    for (const enrollment of allEnrollments) {
      if (enrollment.studentId === auth.id && enrollment.status === "active") accessibleInstanceIds.add(enrollment.instanceId);
    }
  }

  const accessibleInstances = allInstances
    .filter((instance) => accessibleInstanceIds.has(instance.id))
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime() || a.displayName.localeCompare(b.displayName));

  const accessibleIds = new Set(accessibleInstances.map((instance) => instance.id));
  const accessibleEnrollments = allEnrollments.filter((row) => accessibleIds.has(row.instanceId) && row.status === "active");
  const accessibleAssessments = allAssessments.filter((row) => accessibleIds.has(row.instanceId));
  const accessibleAssessmentIds = new Set(accessibleAssessments.map((row) => row.id));
  const accessibleSessions = allSessions.filter((row) => accessibleIds.has(row.instanceId));
  const accessibleSessionIds = new Set(accessibleSessions.map((row) => row.id));

  const assessmentById = new Map(allAssessments.map((row) => [row.id, row]));
  const instanceById = new Map(allInstances.map((row) => [row.id, row]));
  const assignmentDetailByAssessment = new Map(allAssignmentDetails.map((row) => [row.assessmentId, row]));
  const scoreByKey = new Map<string, ScoreRow>();
  for (const score of allScores) scoreByKey.set(`${score.assessmentId}:${score.enrollmentId}`, score);
  const submissionByKey = new Map<string, SubmissionRow>();
  for (const submission of allSubmissions) submissionByKey.set(`${submission.assessmentId}:${submission.enrollmentId}`, submission);
  const recordsBySession = new Map<string, RecordRow[]>();
  for (const record of allRecords) {
    if (!accessibleSessionIds.has(record.sessionId)) continue;
    const list = recordsBySession.get(record.sessionId) ?? [];
    list.push(record);
    recordsBySession.set(record.sessionId, list);
  }

  const sessionsByInstance = new Map<string, SessionRow[]>();
  for (const session of accessibleSessions) {
    const list = sessionsByInstance.get(session.instanceId) ?? [];
    list.push(session);
    sessionsByInstance.set(session.instanceId, list);
  }
  for (const list of sessionsByInstance.values()) {
    list.sort((a, b) => a.sessionDate.localeCompare(b.sessionDate));
  }

  const publishedWeightSets = allWeightSets
    .filter((set) => set.status === "published" && accessibleIds.has(set.instanceId))
    .sort((a, b) => {
      const at = a.submittedAt ? new Date(a.submittedAt).getTime() : 0;
      const bt = b.submittedAt ? new Date(b.submittedAt).getTime() : 0;
      if (bt !== at) return bt - at;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  const latestWeightSetByInstance = new Map<string, typeof publishedWeightSets[number]>();
  for (const set of publishedWeightSets) {
    if (!latestWeightSetByInstance.has(set.instanceId)) latestWeightSetByInstance.set(set.instanceId, set);
  }
  const weightsBySet = new Map<string, Map<string, number>>();
  for (const weight of allWeights) {
    const map = weightsBySet.get(weight.weightSetId) ?? new Map<string, number>();
    map.set(weight.assessmentId, weight.weightBasisPoints);
    weightsBySet.set(weight.weightSetId, map);
  }

  const weightMapForInstance = (instanceId: string) => {
    const set = latestWeightSetByInstance.get(instanceId);
    return set ? (weightsBySet.get(set.id) ?? new Map<string, number>()) : new Map<string, number>();
  };

  const averageForStudent = (instanceId: string, studentId: string): number | null => {
    const enrollment = (enrollmentsByInstanceAll.get(instanceId) ?? []).find((row) => row.studentId === studentId);
    if (!enrollment) return null;
    const weights = weightMapForInstance(instanceId);
    let numerator = 0;
    let denominator = 0;
    for (const [assessmentId, weightBp] of weights.entries()) {
      const assessment = assessmentById.get(assessmentId);
      if (!assessment || assessment.maxScore <= 0) continue;
      const score = scoreByKey.get(`${assessmentId}:${enrollment.id}`)?.score;
      if (score === null || score === undefined) continue;
      numerator += (score / assessment.maxScore) * weightBp;
      denominator += weightBp;
    }
    if (denominator <= 0) return null;
    return Math.round((numerator / denominator) * 100) / 100;
  };

  const classAverageForInstance = (instanceId: string): number => {
    const enrollmentRows = enrollmentsByInstanceAll.get(instanceId) ?? [];
    const values = enrollmentRows
      .map((row) => averageForStudent(instanceId, row.studentId))
      .filter((value): value is number => value !== null);
    if (!values.length) return 0;
    return Math.round((values.reduce((sum, value) => sum + value, 0) / values.length) * 100) / 100;
  };

  const teacherNameForInstance = (instanceId: string) => {
    const assignments = teachersByInstance.get(instanceId) ?? [];
    const lead = assignments.find((row) => row.isLead) ?? assignments[0];
    return lead ? (userById.get(lead.teacherId)?.fullName ?? "Unassigned") : "Unassigned";
  };

  const teacherIdForInstance = (instanceId: string) => {
    const assignments = teachersByInstance.get(instanceId) ?? [];
    const lead = assignments.find((row) => row.isLead) ?? assignments[0];
    return lead?.teacherId ?? "";
  };

  const teacherDepartmentForInstance = (instanceId: string) => {
    const teacherId = teacherIdForInstance(instanceId);
    const profile = teacherProfileByUserId.get(teacherId);
    return profile?.departmentId ? (departmentById.get(profile.departmentId)?.name ?? "") : "";
  };

  const subjects: SubjectInstance[] = accessibleInstances.map((instance) => {
    const catalog = catalogById.get(instance.subjectId);
    const parsed = parseSchedule(instance.scheduleLabel);
    const color = COLORS.includes(instance.colorKey as SubjectColor) ? (instance.colorKey as SubjectColor) : "indigo";
    const icon = ICONS.includes(instance.iconKey as SubjectIcon) ? (instance.iconKey as SubjectIcon) : "book";
    const average = classAverageForInstance(instance.id);
    const enrollmentRows = enrollmentsByInstanceAll.get(instance.id) ?? [];
    const subjectAssessments = accessibleAssessments.filter((row) => row.instanceId === instance.id);
    const subject: SubjectInstance = {
      id: instance.id,
      name: catalog?.name ?? instance.displayName,
      batch: instance.batchLabel,
      displayName: instance.displayName,
      adminBatchLabel: instance.batchLabel,
      term: `${instance.term} ${instance.academicYear}`,
      year: instance.academicYear,
      termName: instance.term,
      teacher: teacherNameForInstance(instance.id),
      teacherId: teacherIdForInstance(instance.id),
      schedule: parsed.schedule,
      room: parsed.room,
      color,
      icon,
      status: instance.status,
      adminStatusLabel: instance.status === "open" ? "Open" : "Grades Updating",
      studentsCount: enrollmentRows.length,
      classAverage: average,
      assessmentsCount: subjectAssessments.length,
      welcomeNote: instance.welcomeNote ?? ""
    };
    if (auth.role === "student") {
      const enrollment = enrollmentRows.find((row) => row.studentId === auth.id);
      const studentAverage = enrollment ? averageForStudent(instance.id, auth.id) : null;
      if (studentAverage !== null) {
        subject.studentGrade = Math.round(studentAverage * 10) / 10;
        subject.studentLetter = letterForScore(studentAverage);
      }
      if (enrollment) {
        subject.studentAttendance = attendanceSummary(sessionsByInstance.get(instance.id) ?? [], allRecords, enrollment.id).percent;
      }
    }
    return subject;
  });

  const notesBySubject: Record<string, MaterialNote[]> = {};
  const teacherMaterialsBySubject: Record<string, TeacherMaterial[]> = {};
  const studentAssessmentsBySubject: Record<string, StudentAssessment[]> = {};
  const assignmentsBySubject: Record<string, AssignmentItem[]> = {};
  const attendanceBySubject: Record<string, AttendanceLogEntry[]> = {};
  const attendanceSummaryBySubject: Record<string, AttendanceSummary> = {};
  const attendanceSessionsBySubject: Record<string, AttendanceSessionInfo[]> = {};
  const submissionRoster: Record<string, SubmissionEntry[]> = {};
  const assignmentDetailsById: Record<string, AssignmentDetail> = {};
  const studentRosterBySubject: Record<string, StudentRosterPerson[]> = {};
  const enrollmentsBySubject: Record<string, EnrollmentRef[]> = {};
  const announcementsBySubject: Record<string, AnnouncementItem[]> = {};
  const subjectCommentsBySubject: Record<string, import("@tuition/shared").SubjectComment[]> = {};
  const allAssignments: AssignmentItem[] = [];

  const activityIconForSubject = (subject: SubjectInstance): StudentActivityItem["icon"] => {
    if (subject.icon === "book") return "book";
    if (subject.icon === "flask" || subject.icon === "microscope" || subject.icon === "brain") return "lab";
    if (subject.icon === "sigma" || subject.icon === "calculator") return "file";
    return "flash";
  };

  for (const instance of accessibleInstances) {
    const catalog = catalogById.get(instance.subjectId);
    const subject = subjects.find((item) => item.id === instance.id)!;
    const instanceAssessments = sortAssessments(accessibleAssessments.filter((row) => row.instanceId === instance.id));
    const enrollmentRows = enrollmentsByInstanceAll.get(instance.id) ?? [];
    const sessions = sessionsByInstance.get(instance.id) ?? [];
    const weights = weightMapForInstance(instance.id);

    const instanceMaterials = allMaterials
      .filter((material) => material.instanceId === instance.id)
      .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
    const instanceAnnouncements = allAnnouncements
      .filter((announcement) => announcement.instanceId === instance.id)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    notesBySubject[instance.id] = instanceMaterials.map((material) => {
      const file = material.fileId ? fileById.get(material.fileId) : undefined;
      const fileType = file ? (file.mimeType.includes("pdf") ? "PDF" : file.originalName.split(".").pop()?.toUpperCase() ?? "FILE") : "NOTE";
      return {
        id: material.id,
        subjectId: instance.id,
        title: material.title,
        fileType,
        size: formatSize(file?.sizeBytes),
        uploadedLabel: formatShortDate(material.publishedAt),
        fileId: material.fileId ?? null
      };
    });

    const assignmentAssessments = instanceAssessments.filter((assessment) => assessment.type === "assignment" && assignmentDetailByAssessment.has(assessment.id));
    const studentAssignments: AssignmentItem[] = [];

    for (const assessment of assignmentAssessments) {
      const detail = assignmentDetailByAssessment.get(assessment.id)!;
      const file = detail.attachmentFileId ? fileById.get(detail.attachmentFileId) : undefined;
      const enrollment = enrollmentRows.find((row) => row.studentId === auth.id);
      const submission = enrollment ? submissionByKey.get(`${assessment.id}:${enrollment.id}`) : undefined;
      const status: AssignmentItem["status"] = submission?.submittedAt
        ? "submitted"
        : new Date(detail.dueAt).getTime() < Date.now()
          ? "past-due"
          : "pending";
      const actionLabel: AssignmentItem["actionLabel"] = status === "pending" ? "Open" : "View";
      const dueLabel = `Due ${formatShortDate(detail.dueAt)}`;
      const submittedLabel = submission?.submittedAt ? `Submitted ${formatShortDate(submission.submittedAt)}` : undefined;
      const item: AssignmentItem = {
        id: assessment.id,
        subjectId: instance.id,
        title: assessment.title,
        dueLabel,
        points: assessment.maxScore,
        status,
        actionLabel,
        ...(submittedLabel ? { submittedLabel } : {})
      };
      if (auth.role === "student") studentAssignments.push(item);

      const hasAttachment = Boolean(detail.attachmentFileId && file);
      const attachmentName = file?.originalName ?? (detail.attachmentFileId ? "Attached file unavailable" : "No attachment uploaded");
      const attachmentSize = file ? formatSize(file.sizeBytes) : "No file attached";
      assignmentDetailsById[assessment.id] = {
        id: assessment.id,
        subjectId: instance.id,
        title: assessment.title,
        dueAt: new Date(detail.dueAt).toISOString(),
        subjectLine: instance.displayName,
        dueLine: `${dueLabel} • ${assessment.maxScore} pts`,
        points: assessment.maxScore,
        statusLabel: status === "submitted" ? "Submitted" : status === "past-due" ? "Past Due" : "Pending",
        instructions: detail.instructions ?? "Review the lesson notes and complete the assignment. Upload one clear PDF with your worked solutions.",
        attachmentName,
        attachmentMeta: attachmentSize,
        attachmentOwner: hasAttachment ? subject.teacher : "No file uploaded",
        attachmentSize,
        attachmentFileId: detail.attachmentFileId ?? null
      };

      const rosterRows = auth.role === "student"
        ? (enrollment ? [enrollment] : [])
        : enrollmentRows;
      submissionRoster[assessment.id] = rosterRows.map((row) => {
        const student = userById.get(row.studentId);
        const rowSubmission = submissionByKey.get(`${assessment.id}:${row.id}`);
        if (!rowSubmission?.submittedAt) {
          return { studentId: row.studentId, submitted: false, submittedLabel: "Not submitted yet" };
        }
        const submittedFile = rowSubmission.fileId ? fileById.get(rowSubmission.fileId) : undefined;
        const fileName = submittedFile?.originalName ?? `${assessment.title.replace(/\s+/g, "_")}_${(student?.fullName ?? "Student").replace(/\s+/g, "_")}.pdf`;
        return {
          studentId: row.studentId,
          submitted: true,
          submittedLabel: `Submitted ${formatShortDate(rowSubmission.submittedAt)} • ${timeFormat.format(new Date(rowSubmission.submittedAt))}`,
          fileId: rowSubmission.fileId ?? null,
          fileName,
          fileSize: formatSize(submittedFile?.sizeBytes),
          filePages: 2 + ((assessment.title.length + (student?.fullName.length ?? 0)) % 3)
        };
      });
    }

    if (auth.role === "student") {
      assignmentsBySubject[instance.id] = studentAssignments;
      allAssignments.push(...studentAssignments);
    }

    if (auth.role === "teacher" || auth.role === "admin") {
      const materialsForSubject: TeacherMaterial[] = [];
      for (const material of instanceMaterials) {
        const file = material.fileId ? fileById.get(material.fileId) : undefined;
        const fileType = file ? (file.mimeType.includes("pdf") ? "PDF" : file.originalName.split(".").pop()?.toUpperCase() ?? "FILE") : "NOTE";
        materialsForSubject.push({
          id: material.id,
          title: material.title,
          meta: `Notes • ${fileType} ${formatSize(file?.sizeBytes)} • ${formatShortDate(material.publishedAt)}`,
          type: "notes",
          actionLabel: "Edit",
          tone: subject.color,
          fileId: material.fileId ?? undefined
        });
      }
      for (const assessment of assignmentAssessments) {
        const detail = assignmentDetailByAssessment.get(assessment.id)!;
        const submittedCount = enrollmentRows.filter((row) => submissionByKey.get(`${assessment.id}:${row.id}`)?.submittedAt).length;
        materialsForSubject.push({
          id: `assignment-${assessment.id}`,
          title: assessment.title,
          meta: `Assignment • Due ${formatShortDate(detail.dueAt)} • ${submittedCount}/${enrollmentRows.length} submitted`,
          type: "assignment",
          actionLabel: "Review",
          tone: "orange",
          assignmentId: assessment.id,
          fileId: detail.attachmentFileId ?? undefined
        });
      }
      teacherMaterialsBySubject[instance.id] = materialsForSubject;
    }

    const sortedSessionsDesc = [...sessions].sort((a, b) => b.sessionDate.localeCompare(a.sessionDate) || b.createdAt.getTime() - a.createdAt.getTime());
    attendanceSessionsBySubject[instance.id] = sortedSessionsDesc.map((session) => {
      const sessionRecords = (recordsBySession.get(session.id) ?? []).filter((record) =>
        enrollmentRows.some((row) => row.id === record.enrollmentId)
      );
      const present = sessionRecords.filter((record) => record.status === "present").length;
      const late = sessionRecords.filter((record) => record.status === "late").length;
      const absent = sessionRecords.filter((record) => record.status === "absent").length;
      const excused = sessionRecords.filter((record) => record.status === "excused").length;
      return {
        id: session.id,
        date: session.sessionDate,
        sessionNumber: sessions.findIndex((item) => item.id === session.id) + 1,
        topic: session.topic ?? "Class session",
        present,
        late,
        absent,
        excused,
        unrecorded: Math.max(0, enrollmentRows.length - sessionRecords.length),
        recordedCount: sessionRecords.length,
        totalStudents: enrollmentRows.length
      };
    });

    const visibleAnnouncements = instanceAnnouncements.filter((announcement) => {
      if (auth.role !== "student") return true;
      return announcement.audience === "all" || announcement.audience === "students";
    });
    announcementsBySubject[instance.id] = visibleAnnouncements.map((announcement) => ({
      id: announcement.id,
      title: announcement.title,
      body: announcement.body,
      audience: announcement.audience,
      createdAt: new Date(announcement.createdAt).toISOString()
    }));

    if (auth.role === "student") {
      const enrollment = enrollmentRows.find((row) => row.studentId === auth.id);
      if (enrollment) {
        subject.studentTeacherComment = enrollment.teacherComment ?? null;
        attendanceSummaryBySubject[instance.id] = attendanceSummary(sessions, allRecords, enrollment.id);
        attendanceBySubject[instance.id] = sortedSessionsDesc.map((session) => {
          const sessionIndex = sessions.findIndex((item) => item.id === session.id);
          const record = allRecords.find((item) => item.sessionId === session.id && item.enrollmentId === enrollment.id);
          const parsedTime = parseSchedule(instance.scheduleLabel).time;
          const status = record
            ? (capitalize(record.status) as AttendanceLogEntry["status"])
            : "Not recorded";
          return {
            id: session.id,
            sessionNumber: sessionIndex + 1,
            topic: session.topic ?? "Class session",
            dateLabel: formatWeekdayDate(session.sessionDate, parsedTime || undefined),
            status
          };
        });
        studentAssessmentsBySubject[instance.id] = instanceAssessments
          .filter((assessment) => {
            const score = scoreByKey.get(`${assessment.id}:${enrollment.id}`);
            return score?.score !== null && score?.score !== undefined;
          })
          .map((assessment) => {
            const scoreRow = scoreByKey.get(`${assessment.id}:${enrollment.id}`)!;
            const score = scoreRow.score!;
            const percent = Math.round((score / assessment.maxScore) * 1000) / 10;
            return {
              id: assessment.id,
              subjectId: instance.id,
              title: assessment.title,
              category: assessment.type === "other" ? "diagnostic" : assessment.type,
              weightPercent: (weights.get(assessment.id) ?? 0) / 100,
              gradedLabel: `Graded ${formatShortDate(scoreRow.gradedAt ?? assessment.updatedAt)}`,
              score,
              maxScore: assessment.maxScore,
              percent,
              letter: letterForScore(score, assessment.maxScore)
            };
          });
      }
    }

    if (auth.role === "teacher" || auth.role === "admin") {
      const roster: StudentRosterPerson[] = enrollmentRows.map((row) => {
        const student = userById.get(row.studentId);
        const profile = profileByUserId.get(row.studentId);
        return {
          id: row.studentId,
          name: student?.fullName ?? "Student",
          initials: initials(student?.fullName ?? "Student"),
          directoryId: profile?.directoryId ?? "—",
          form: profile?.form ?? profile?.gradeLevel ?? "—",
          email: student?.email ?? ""
        };
      });
      studentRosterBySubject[instance.id] = roster;
      enrollmentsBySubject[instance.id] = enrollmentRows.map((row) => ({ id: row.id, studentId: row.studentId }));
      subjectCommentsBySubject[instance.id] = enrollmentRows.map((row) => {
        const student = userById.get(row.studentId);
        const profile = profileByUserId.get(row.studentId);
        const author = row.teacherCommentAuthorUserId ? userById.get(row.teacherCommentAuthorUserId) : null;
        return {
          enrollmentId: row.id,
          studentId: row.studentId,
          studentName: student?.fullName ?? "Student",
          directoryId: profile?.directoryId ?? "—",
          comment: row.teacherComment ?? null,
          authorName: author?.fullName ?? null,
          updatedAt: row.teacherCommentUpdatedAt ? new Date(row.teacherCommentUpdatedAt).toISOString() : null
        };
      });
    }
  }

  const teacherAssessments: TeacherAssessment[] = [];
  if (auth.role === "teacher" || auth.role === "admin") {
    for (const instance of accessibleInstances) {
      const enrollmentRows = enrollmentsByInstanceAll.get(instance.id) ?? [];
      for (const assessment of sortAssessments(accessibleAssessments.filter((row) => row.instanceId === instance.id))) {
        const scoresMap: Record<string, number | null> = {};
        let gradedCount = 0;
        let totalPercent = 0;
        for (const enrollment of enrollmentRows) {
          const score = scoreByKey.get(`${assessment.id}:${enrollment.id}`)?.score ?? null;
          scoresMap[enrollment.studentId] = score;
          if (score !== null) {
            gradedCount += 1;
            totalPercent += (score / assessment.maxScore) * 100;
          }
        }
        teacherAssessments.push({
          id: assessment.id,
          subjectId: instance.id,
          title: assessment.title,
          maxScore: assessment.maxScore,
          gradedCount,
          totalCount: enrollmentRows.length,
          classAverage: gradedCount ? Math.round((totalPercent / gradedCount) * 10) / 10 : 0,
          kind: assessment.type === "other" ? "quiz" : assessment.type,
          scores: scoresMap
        });
      }
    }
  }

  const teacherHomeActivity: TeacherActivityItem[] = [];
  const studentHomeActivities: StudentActivityItem[] = [];

  if (auth.role === "teacher") {
    const items: Array<{ instanceId: string; assessment: AssessmentRow; detail: typeof assignmentDetailByAssessment extends Map<string, infer V> ? V : never; submittedCount: number; totalCount: number; ungradedCount: number }> = [];
    const gradedByAssessment = new Map<string, number>();
    for (const instance of accessibleInstances) {
      const enrollmentRows = enrollmentsByInstanceAll.get(instance.id) ?? [];
      for (const assessment of accessibleAssessments.filter((row) => row.instanceId === instance.id && row.type === "assignment")) {
        const detail = assignmentDetailByAssessment.get(assessment.id);
        if (!detail) continue;
        const submitted = enrollmentRows.filter((row) => {
          const submission = submissionByKey.get(`${assessment.id}:${row.id}`);
          return Boolean(submission?.submittedAt);
        });
        const ungraded = submitted.filter((row) => submissionByKey.get(`${assessment.id}:${row.id}`)?.status !== "graded").length;
        gradedByAssessment.set(assessment.id, enrollmentRows.filter((row) => scoreByKey.get(`${assessment.id}:${row.id}`)?.score !== null && scoreByKey.get(`${assessment.id}:${row.id}`)?.score !== undefined).length);
        items.push({
          instanceId: instance.id,
          assessment,
          detail,
          submittedCount: submitted.length,
          totalCount: enrollmentRows.length,
          ungradedCount: ungraded
        });
      }
    }
    const upcoming = items
      .filter((item) => new Date(item.detail.dueAt).getTime() >= Date.now())
      .sort((a, b) => new Date(a.detail.dueAt).getTime() - new Date(b.detail.dueAt).getTime());
    const deadline = upcoming[0] ?? [...items].sort((a, b) => new Date(b.detail.dueAt).getTime() - new Date(a.detail.dueAt).getTime())[0];
    if (deadline) {
      const subject = subjects.find((item) => item.id === deadline.instanceId)!;
      const daysLeft = Math.max(0, Math.ceil((new Date(deadline.detail.dueAt).getTime() - Date.now()) / DAY));
      teacherHomeActivity.push({
        id: `deadline-${deadline.assessment.id}`,
        title: daysLeft === 0 ? "Assignment due today" : `Assignment deadline in ${daysLeft} ${daysLeft === 1 ? "day" : "days"}`,
        subtitle: `${deadline.assessment.title} • ${deadline.submittedCount}/${deadline.totalCount} submitted`,
        tone: subject.color,
        icon: "clock",
        actionLabel: "Open",
        actionStyle: "dark",
        target: `/teacher/submissions/${deadline.instanceId}/${deadline.assessment.id}`
      });
    }
    const gradeCandidate = [...items].sort((a, b) => b.ungradedCount - a.ungradedCount || b.submittedCount - a.submittedCount)[0];
    if (gradeCandidate) {
      const subject = subjects.find((item) => item.id === gradeCandidate.instanceId)!;
      teacherHomeActivity.push({
        id: `submissions-${gradeCandidate.assessment.id}`,
        title: `${gradeCandidate.submittedCount} ${gradeCandidate.submittedCount === 1 ? "student" : "students"} submitted`,
        subtitle: `${gradeCandidate.assessment.title} • ${gradeCandidate.ungradedCount > 0 ? "Ready to grade" : "All caught up"}`,
        tone: "emerald",
        icon: "lab",
        actionLabel: "Grade",
        actionStyle: "dark",
        target: `/teacher/grade-select/${gradeCandidate.instanceId}`
      });
    }
    const latestGradedAssessment = [...accessibleAssessments]
      .map((assessment) => ({
        assessment,
        gradedCount: accessibleEnrollments.filter((row) => row.instanceId === assessment.instanceId && scoreByKey.get(`${assessment.id}:${row.id}`)?.score !== null && scoreByKey.get(`${assessment.id}:${row.id}`)?.score !== undefined).length
      }))
      .filter((item) => item.gradedCount > 0)
      .sort((a, b) => new Date(b.assessment.updatedAt).getTime() - new Date(a.assessment.updatedAt).getTime())[0];
    if (latestGradedAssessment) {
      const subject = subjects.find((item) => item.id === latestGradedAssessment.assessment.instanceId)!;
      teacherHomeActivity.push({
        id: `scores-${latestGradedAssessment.assessment.id}`,
        title: `${latestGradedAssessment.assessment.title} scores published`,
        subtitle: `${subject.displayName} • ${latestGradedAssessment.gradedCount} students`,
        tone: subject.color,
        icon: "table",
        actionLabel: "View",
        actionStyle: "light",
        target: `/teacher/subject/${subject.id}/grades`
      });
    }
  }

  if (auth.role === "student") {
    let materialCount = 0;
    let deadlineCount = 0;
    for (const instance of accessibleInstances) {
      const subject = subjects.find((item) => item.id === instance.id)!;
      if (materialCount < 4) {
        const material = allMaterials
          .filter((item) => item.instanceId === instance.id)
          .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime())[0];
        if (material) {
          studentHomeActivities.push({
            id: `material-${material.id}`,
            title: `New material in ${(catalogById.get(instance.subjectId)?.name ?? instance.displayName)}`,
            subtitle: `${material.title} • ${subject.teacher}`,
            category: "materials",
            tone: subject.color,
            icon: activityIconForSubject(subject),
            subjectId: instance.id
          });
          materialCount += 1;
        }
      }
      if (deadlineCount < 4) {
        const assignment = (assignmentsBySubject[instance.id] ?? [])
          .filter((item) => item.status === "pending")
          .sort((a, b) => {
            const da = assignmentDetailByAssessment.get(a.id)?.dueAt;
            const db = assignmentDetailByAssessment.get(b.id)?.dueAt;
            return new Date(da ?? 0).getTime() - new Date(db ?? 0).getTime();
          })[0];
        if (assignment) {
          const detail = assignmentDetailByAssessment.get(assignment.id);
          studentHomeActivities.push({
            id: `deadline-${assignment.id}`,
            title: assignment.title,
            subtitle: `Due ${formatShortDate(detail?.dueAt)} • ${subject.teacher}`,
            category: "deadlines",
            tone: subject.color,
            icon: subject.icon === "book" ? "book" : subject.icon === "flask" || subject.icon === "microscope" ? "lab" : "flash",
            subjectId: instance.id
          });
          deadlineCount += 1;
        }
      }
    }
  }

  const currentAccount = userById.get(auth.id);
  const adminProfile: AdminProfile | null = auth.role === "admin" && currentAccount
    ? { id: currentAccount.id, name: currentAccount.fullName, initials: initials(currentAccount.fullName), email: currentAccount.email }
    : null;

  let studentProfile: StudentProfile | null = null;
  if (auth.role === "student" && currentAccount) {
    const academicProfile = profileByUserId.get(currentAccount.id);
    const averages = accessibleInstances
      .map((instance) => averageForStudent(instance.id, currentAccount.id))
      .filter((value): value is number => value !== null);
    const attendanceValues = Object.values(attendanceSummaryBySubject)
      .filter((summary) => summary.totalSessions > 0)
      .map((summary) => summary.percent);
    const overallAverage = averages.length ? Math.round((averages.reduce((sum, value) => sum + value, 0) / averages.length) * 10) / 10 : 0;
    const attendanceRate = attendanceValues.length ? Math.round((attendanceValues.reduce((sum, value) => sum + value, 0) / attendanceValues.length) * 10) / 10 : 0;
    const highestInstance = accessibleInstances
      .map((instance) => ({ instance, average: averageForStudent(instance.id, currentAccount.id) }))
      .filter((item): item is { instance: typeof accessibleInstances[number]; average: number } => item.average !== null)
      .sort((a, b) => b.average - a.average)[0];
    const highestName = highestInstance ? (catalogById.get(highestInstance.instance.subjectId)?.name ?? highestInstance.instance.displayName) : "—";
    studentProfile = {
      id: currentAccount.id,
      name: currentAccount.fullName,
      firstName: fullNameParts(currentAccount.fullName).first,
      initials: initials(currentAccount.fullName),
      directoryId: academicProfile?.directoryId ?? "—",
      form: academicProfile?.form ?? academicProfile?.gradeLevel ?? "—",
      email: currentAccount.email,
      overallAverage,
      attendanceRate,
      highestSubject: highestInstance ? `${highestName} (${Math.round(highestInstance.average)}%)` : "No grades yet",
      subjectIds: accessibleInstances.map((instance) => instance.id)
    };
  }

  let teacherProfile: TeacherProfile | null = null;
  if (auth.role === "teacher" && currentAccount) {
    const profile = teacherProfileByUserId.get(currentAccount.id);
    const department = profile?.departmentId ? departmentById.get(profile.departmentId)?.name ?? "Faculty" : "Faculty";
    let submissionsToGrade = 0;
    for (const assessment of accessibleAssessments.filter((row) => row.type === "assignment")) {
      for (const enrollment of accessibleEnrollments.filter((row) => row.instanceId === assessment.instanceId)) {
        const submission = submissionByKey.get(`${assessment.id}:${enrollment.id}`);
        if (submission?.submittedAt && submission.status !== "graded") submissionsToGrade += 1;
      }
    }
    teacherProfile = {
      id: currentAccount.id,
      name: currentAccount.fullName,
      shortName: currentAccount.fullName,
      greetingName: greetingName(currentAccount.fullName),
      initials: initials(currentAccount.fullName),
      department,
      email: currentAccount.email,
      status: currentAccount.status === "active" ? "Active" : "Sign-in blocked",
      subjectIds: accessibleInstances.map((instance) => instance.id),
      activeSubjects: accessibleInstances.length,
      submissionsToGrade
    };
  }

  const directoryPeople: DirectoryPerson[] = [];
  const facultyDirectory: DirectoryPerson[] = [];
  const studentDirectory: StudentRosterPerson[] = [];
  if (auth.role === "admin") {
    for (const user of allUsers.filter((row) => row.role === "teacher")) {
      const profile = teacherProfileByUserId.get(user.id);
      const department = profile?.departmentId ? departmentById.get(profile.departmentId)?.name : undefined;
      const assignedSubjectIds = allInstanceTeachers.filter((row) => row.teacherId === user.id).map((row) => row.instanceId);
      const person: DirectoryPerson = {
        id: user.id,
        name: user.fullName,
        initials: initials(user.fullName),
        role: "Faculty",
        department: department ?? "Faculty",
        directoryId: profile?.directoryId,
        email: user.email,
        status: statusLabel(user.status),
        assignedSubjectIds,
        subjectCount: assignedSubjectIds.length
      };
      facultyDirectory.push(person);
      directoryPeople.push(person);
    }
    for (const user of allUsers.filter((row) => row.role === "student")) {
      const profile = profileByUserId.get(user.id);
      const assignedSubjectIds = allEnrollments.filter((row) => row.studentId === user.id && row.status === "active").map((row) => row.instanceId);
      const person: DirectoryPerson = {
        id: user.id,
        name: user.fullName,
        initials: initials(user.fullName),
        role: "Student",
        directoryId: profile?.directoryId,
        form: profile?.form ?? profile?.gradeLevel ?? undefined,
        email: user.email,
        status: statusLabel(user.status),
        assignedSubjectIds,
        subjectCount: assignedSubjectIds.length
      };
      directoryPeople.push(person);
      studentDirectory.push({
        id: user.id,
        name: user.fullName,
        initials: initials(user.fullName),
        directoryId: profile?.directoryId ?? "—",
        form: profile?.form ?? profile?.gradeLevel ?? "—",
        email: user.email
      });
    }
    studentDirectory.sort((a, b) => a.directoryId.localeCompare(b.directoryId));
  }

  const account = {
    id: currentAccount?.id ?? auth.id,
    email: currentAccount?.email ?? "",
    fullName: currentAccount?.fullName ?? "User",
    role: currentAccount?.role ?? auth.role,
    status: currentAccount?.status ?? "active",
    initials: initials(currentAccount?.fullName ?? "User")
  };

  const snapshot: WorkspaceSnapshot = {
    account,
    student: studentProfile,
    teacher: teacherProfile,
    admin: adminProfile,
    subjects,
    adminInstanceIds: auth.role === "admin" ? accessibleInstances.map((instance) => instance.id) : [],
    teacherAssignedSubjectIds: auth.role === "teacher" ? accessibleInstances.map((instance) => instance.id) : [],
    notesBySubject,
    studentAssessmentsBySubject,
    attendanceBySubject,
    attendanceSummaryBySubject,
    attendanceSessionsBySubject,
    assignmentsBySubject,
    allAssignments,
    assignmentDetails: assignmentDetailsById,
    teacherAssessments,
    teacherMaterialsBySubject,
    teacherHomeActivity,
    studentHomeActivities,
    submissionRoster,
    directoryPeople,
    facultyDirectory,
    studentDirectory,
    studentRosterBySubject,
    enrollmentsBySubject,
    announcementsBySubject,
    subjectCommentsBySubject
  };

  res.json({ snapshot });
}));

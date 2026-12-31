import { Router } from "express";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "../../db/index.js";
import { announcements, announcementRecipients, assessmentScores, assessments, assignmentDetails, assignmentSubmissions, attendanceRecords, classSessions, enrollments, instanceTeachers, subjectCatalog, subjectInstances, users } from "../../db/schema/index.js";
import { asyncHandler } from "../../lib/async-handler.js";
import { requireAuth } from "../../middleware/auth.js";
import { calculateInstanceAverages } from "../assessments/service.js";

export const dashboardRouter = Router();
dashboardRouter.use(requireAuth);

dashboardRouter.get("/dashboard", asyncHandler(async (req, res) => {
  const auth = req.auth!;

  if (auth.role === "admin") {
    const [[u], [inst], [enr]] = await Promise.all([
      db.select({ count: sql<number>`count(*)::int` }).from(users),
      db.select({ count: sql<number>`count(*)::int` }).from(subjectInstances),
      db.select({ count: sql<number>`count(*)::int` }).from(enrollments).where(eq(enrollments.status, "active")),
    ]);
    const recent = await db.select().from(subjectInstances).orderBy(desc(subjectInstances.createdAt)).limit(10);
    return res.json({ role: "admin", counts: { users: u.count, subjectInstances: inst.count, activeEnrollments: enr.count }, recentInstances: recent });
  }

  if (auth.role === "teacher") {
    const assigned = await db.select({ instance: subjectInstances, subject: subjectCatalog })
      .from(instanceTeachers)
      .innerJoin(subjectInstances, eq(subjectInstances.id, instanceTeachers.instanceId))
      .innerJoin(subjectCatalog, eq(subjectCatalog.id, subjectInstances.subjectId))
      .where(eq(instanceTeachers.teacherId, auth.id));
    const instanceIds = assigned.map((a) => a.instance.id);
    const enrollmentRows = instanceIds.length ? await db.select().from(enrollments).where(inArray(enrollments.instanceId, instanceIds)) : [];
    const dueSoon = instanceIds.length
      ? await db.select({ assessment: assessments, assignment: assignmentDetails, instance: subjectInstances })
          .from(assessments)
          .innerJoin(assignmentDetails, eq(assignmentDetails.assessmentId, assessments.id))
          .innerJoin(subjectInstances, eq(subjectInstances.id, assessments.instanceId))
          .where(inArray(assessments.instanceId, instanceIds))
          .orderBy(desc(assignmentDetails.dueAt))
          .limit(10)
      : [];
    return res.json({
      role: "teacher",
      counts: { subjects: assigned.length, students: new Set(enrollmentRows.map((e) => e.studentId)).size },
      instances: assigned,
      dueSoon
    });
  }

  const myEnrollments = await db.select({ enrollment: enrollments, instance: subjectInstances, subject: subjectCatalog })
    .from(enrollments)
    .innerJoin(subjectInstances, eq(subjectInstances.id, enrollments.instanceId))
    .innerJoin(subjectCatalog, eq(subjectCatalog.id, subjectInstances.subjectId))
    .where(and(eq(enrollments.studentId, auth.id), eq(enrollments.status, "active")));

  const upcoming = myEnrollments.length
    ? await db.select({ assessment: assessments, assignment: assignmentDetails, instance: subjectInstances })
        .from(assessments)
        .innerJoin(assignmentDetails, eq(assignmentDetails.assessmentId, assessments.id))
        .innerJoin(subjectInstances, eq(subjectInstances.id, assessments.instanceId))
        .where(inArray(assessments.instanceId, myEnrollments.map((e) => e.instance.id)))
        .orderBy(desc(assignmentDetails.dueAt))
        .limit(10)
    : [];

  const notifications = await db.select({ recipient: announcementRecipients, announcement: announcements })
    .from(announcementRecipients)
    .innerJoin(announcements, eq(announcements.id, announcementRecipients.announcementId))
    .where(eq(announcementRecipients.userId, auth.id))
    .orderBy(desc(announcements.createdAt))
    .limit(10);

  let overall = null as number | null;
  let attendanceRate = null as number | null;
  const graded: number[] = [];
  const attendancePercents: number[] = [];
  for (const row of myEnrollments) {
    if (row.instance.status !== "open") continue;
    const avgs = await calculateInstanceAverages(row.instance.id);
    const mine = avgs.perStudent.find((p) => p.studentId === auth.id);
    if (mine?.averagePercent != null) graded.push(mine.averagePercent);
    const sessions = await db.select({ id: classSessions.id }).from(classSessions).where(eq(classSessions.instanceId, row.instance.id));
    const sessionIds = sessions.map((s) => s.id);
    if (sessionIds.length) {
      const recs = await db.select().from(attendanceRecords).where(inArray(attendanceRecords.sessionId, sessionIds));
      const mineRecs = recs.filter((r) => r.enrollmentId === row.enrollment.id);
      if (mineRecs.length) {
        const counted = mineRecs.filter((r) => r.status !== "excused").length;
        const score = mineRecs.filter(r => r.status === "present").length + mineRecs.filter(r => r.status === "late").length * 0.5;
        if (counted) attendancePercents.push((score / counted) * 100);
      }
    }
  }
  if (graded.length) overall = Math.round((graded.reduce((a, b) => a + b, 0) / graded.length) * 100) / 100;
  if (attendancePercents.length) attendanceRate = Math.round((attendancePercents.reduce((a, b) => a + b, 0) / attendancePercents.length) * 100) / 100;

  res.json({
    role: "student",
    counts: { subjects: myEnrollments.length },
    overallAverage: overall,
    attendanceRate,
    instances: myEnrollments,
    upcomingAssignments: upcoming,
    notifications
  });
}));

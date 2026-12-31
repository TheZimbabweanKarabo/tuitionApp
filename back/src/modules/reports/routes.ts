import { Router } from "express";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "../../db/index.js";
import { assessmentScores, assessments, attendanceRecords, classSessions, enrollments, subjectCatalog, subjectInstances, users } from "../../db/schema/index.js";
import { asyncHandler } from "../../lib/async-handler.js";
import { requireAuth } from "../../middleware/auth.js";
import { forbidden } from "../../lib/errors.js";
import { calculateInstanceAverages } from "../assessments/service.js";

export const reportsRouter = Router();
reportsRouter.use(requireAuth);

reportsRouter.get("/me/grades-report", asyncHandler(async (req, res) => {
  const auth = req.auth!;
  if (auth.role !== "student") throw forbidden("Only students can generate this report");

  const myEnrollments = await db.select({ enrollment: enrollments, instance: subjectInstances, subject: subjectCatalog })
    .from(enrollments)
    .innerJoin(subjectInstances, eq(subjectInstances.id, enrollments.instanceId))
    .innerJoin(subjectCatalog, eq(subjectCatalog.id, subjectInstances.subjectId))
    .where(and(eq(enrollments.studentId, auth.id), eq(enrollments.status, "active")));

  const subjects = [] as any[];
  for (const row of myEnrollments) {
    const averages = await calculateInstanceAverages(row.instance.id);
    const mine = averages.perStudent.find((p) => p.studentId === auth.id) ?? null;

    const sessions = await db.select({ id: classSessions.id }).from(classSessions).where(eq(classSessions.instanceId, row.instance.id));
    const sessionIds = sessions.map((s) => s.id);
    const records = sessionIds.length
      ? await db.select().from(attendanceRecords).where(inArray(attendanceRecords.sessionId, sessionIds))
      : [];
    const myRecords = records.filter((r) => r.enrollmentId === row.enrollment.id);
    const present = myRecords.filter((r) => r.status === "present").length;
    const late = myRecords.filter((r) => r.status === "late").length;
    const excused = myRecords.filter((r) => r.status === "excused").length;
    const total = myRecords.length;
    const counted = present + late + myRecords.filter((r) => r.status === "absent").length;
    const attendancePercent = counted ? Math.round(((present + late * 0.5) / counted) * 10000) / 100 : null;

    subjects.push({
      instanceId: row.instance.id,
      subjectName: row.subject.name,
      displayName: row.instance.displayName,
      term: row.instance.term,
      academicYear: row.instance.academicYear,
      averagePercent: mine?.averagePercent ?? null,
      attendancePercent,
      attendance: { present, late, excused, absent: myRecords.filter((r) => r.status === "absent").length, total }
    });
  }

  const graded = subjects.filter((s) => s.averagePercent !== null);
  const overallAverage = graded.length ? Math.round((graded.reduce((a, s) => a + s.averagePercent, 0) / graded.length) * 100) / 100 : null;
  const attendanceValues = subjects.filter((s) => s.attendancePercent !== null);
  const attendanceRate = attendanceValues.length ? Math.round((attendanceValues.reduce((a, s) => a + s.attendancePercent, 0) / attendanceValues.length) * 100) / 100 : null;
  const highest = graded.sort((a, b) => b.averagePercent - a.averagePercent)[0] ?? null;

  const [me] = await db.select().from(users).where(eq(users.id, auth.id)).limit(1);
  res.json({
    report: {
      student: me ? { id: me.id, fullName: me.fullName, email: me.email } : null,
      generatedAt: new Date().toISOString(),
      overallAverage,
      attendanceRate,
      highestSubject: highest ? { name: highest.displayName, averagePercent: highest.averagePercent } : null,
      subjects
    }
  });
}));

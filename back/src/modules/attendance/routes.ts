import { Router } from "express";
import { and, desc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "../../db/index.js";
import { attendanceRecords, classSessions, enrollments, studentProfiles, users } from "../../db/schema/index.js";
import { asyncHandler } from "../../lib/async-handler.js";
import { badRequest, forbidden, notFound } from "../../lib/errors.js";
import { requireAuth } from "../../middleware/auth.js";
import { assertCanViewInstance, assertTeacherAssigned, getInstanceOrThrow } from "../../lib/access.js";
import { param } from "../../lib/params.js";
import { logActivity } from "../../lib/activity.js";

export const attendanceRouter = Router();
attendanceRouter.use(requireAuth);

const statusSchema = z.enum(["present", "late", "absent", "excused"]);
const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD");

function summarizeStatuses(statuses: Array<"present" | "late" | "absent" | "excused" | null>) {
  const present = statuses.filter((s) => s === "present").length;
  const late = statuses.filter((s) => s === "late").length;
  const absent = statuses.filter((s) => s === "absent").length;
  const excused = statuses.filter((s) => s === "excused").length;
  const unrecorded = statuses.filter((s) => s === null).length;
  return { present, late, absent, excused, unrecorded, recordedCount: statuses.length - unrecorded, totalStudents: statuses.length };
}

attendanceRouter.get("/instances/:id/attendance/sessions", asyncHandler(async (req, res) => {
  await assertCanViewInstance(param(req.params.id), req.auth!);
  const instanceId = param(req.params.id);
  const rows = await db.select().from(classSessions).where(eq(classSessions.instanceId, instanceId)).orderBy(desc(classSessions.sessionDate));
  const sessionIds = rows.map((row) => row.id);
  const records = sessionIds.length
    ? await db.select().from(attendanceRecords).where(inArray(attendanceRecords.sessionId, sessionIds))
    : [];
  const roster = await db.select({ id: enrollments.id }).from(enrollments).where(and(eq(enrollments.instanceId, instanceId), eq(enrollments.status, "active")));
  const rosterIds = new Set(roster.map((r) => r.id));
  const items = rows.map((session, index) => {
    const sessionRecords = records.filter((record) => record.sessionId === session.id && rosterIds.has(record.enrollmentId));
    const statusByEnrollment = new Map(sessionRecords.map((r) => [r.enrollmentId, r.status]));
    const summary = summarizeStatuses(roster.map((r) => statusByEnrollment.get(r.id) ?? null));
    return {
      id: session.id,
      date: session.sessionDate,
      sessionNumber: rows.length - index,
      topic: session.topic ?? "Class session",
      ...summary
    };
  });
  res.json({ items });
}));

attendanceRouter.post("/instances/:id/attendance/sessions", asyncHandler(async (req, res) => {
  const auth = req.auth!;
  const instance = await getInstanceOrThrow(param(req.params.id));
  if (auth.role === "teacher") await assertTeacherAssigned(instance.id, auth.id);
  else if (auth.role !== "admin") throw forbidden();
  const input = z.object({
    sessionDate: dateSchema,
    topic: z.string().optional().nullable(),
    notes: z.string().optional().nullable(),
    records: z.array(z.object({ enrollmentId: z.string().uuid(), status: statusSchema })).default([])
  }).parse(req.body);

  const enrollmentRows = await db.select({ id: enrollments.id }).from(enrollments).where(and(eq(enrollments.instanceId, instance.id), eq(enrollments.status, "active")));
  const enrollmentIds = new Set(enrollmentRows.map((e) => e.id));
  const seen = new Set<string>();
  for (const r of input.records) {
    if (!enrollmentIds.has(r.enrollmentId)) throw badRequest("Attendance references an enrollment outside this instance");
    if (seen.has(r.enrollmentId)) throw badRequest("Duplicate attendance record for a student");
    seen.add(r.enrollmentId);
  }
  if (seen.size !== enrollmentRows.length) throw badRequest("Attendance must be recorded for every active student");

  const result = await db.transaction(async (tx) => {
    const [session] = await tx.insert(classSessions).values({
      instanceId: instance.id,
      sessionDate: input.sessionDate,
      topic: input.topic ?? null,
      notes: input.notes ?? null,
      createdByUserId: auth.id
    }).returning();
    if (input.records.length) {
      await tx.insert(attendanceRecords).values(input.records.map((r) => ({ sessionId: session.id, enrollmentId: r.enrollmentId, status: r.status, recordedByUserId: auth.id })));
    }
    return session;
  });
  await logActivity({ actorUserId: auth.id, instanceId: instance.id, action: "attendance.session_created", entityType: "class_session", entityId: result.id, summary: `Recorded attendance for ${result.sessionDate}` });
  res.status(201).json({ session: result });
}));

attendanceRouter.get("/attendance/sessions/:id", asyncHandler(async (req, res) => {
  const [session] = await db.select().from(classSessions).where(eq(classSessions.id, param(req.params.id))).limit(1);
  if (!session) throw notFound("Session not found");
  await assertCanViewInstance(session.instanceId, req.auth!);

  const roster = await db.select({
    enrollmentId: enrollments.id,
    studentId: enrollments.studentId,
    fullName: users.fullName,
    directoryId: studentProfiles.directoryId
  })
    .from(enrollments)
    .innerJoin(users, eq(users.id, enrollments.studentId))
    .leftJoin(studentProfiles, eq(studentProfiles.userId, enrollments.studentId))
    .where(and(eq(enrollments.instanceId, session.instanceId), eq(enrollments.status, "active")));

  const records = await db.select().from(attendanceRecords).where(eq(attendanceRecords.sessionId, session.id));
  const recordByEnrollment = new Map(records.map((record) => [record.enrollmentId, record]));
  const items = roster
    .sort((a, b) => (a.directoryId ?? "").localeCompare(b.directoryId ?? "") || a.fullName.localeCompare(b.fullName))
    .map((row) => ({
      enrollmentId: row.enrollmentId,
      studentId: row.studentId,
      name: row.fullName,
      directoryId: row.directoryId ?? "—",
      status: recordByEnrollment.get(row.enrollmentId)?.status ?? null
    }));

  const summary = summarizeStatuses(items.map((item) => item.status));
  res.json({ session, items, summary });
}));

attendanceRouter.put("/attendance/sessions/:id", asyncHandler(async (req, res) => {
  const auth = req.auth!;
  const [session] = await db.select().from(classSessions).where(eq(classSessions.id, param(req.params.id))).limit(1);
  if (!session) throw notFound("Session not found");
  if (auth.role === "teacher") await assertTeacherAssigned(session.instanceId, auth.id);
  else if (auth.role !== "admin") throw forbidden();
  const input = z.object({
    topic: z.string().optional().nullable(),
    notes: z.string().optional().nullable(),
    records: z.array(z.object({ enrollmentId: z.string().uuid(), status: statusSchema }))
  }).parse(req.body);

  const enrollmentRows = await db.select({ id: enrollments.id }).from(enrollments).where(and(eq(enrollments.instanceId, session.instanceId), eq(enrollments.status, "active")));
  const enrollmentIds = new Set(enrollmentRows.map((e) => e.id));
  const seen = new Set<string>();
  for (const r of input.records) {
    if (!enrollmentIds.has(r.enrollmentId)) throw badRequest("Attendance references an enrollment outside this instance");
    if (seen.has(r.enrollmentId)) throw badRequest("Duplicate attendance record for a student");
    seen.add(r.enrollmentId);
  }
  if (seen.size !== enrollmentRows.length) throw badRequest("Attendance must be recorded for every active student");

  await db.transaction(async (tx) => {
    await tx.update(classSessions).set({
      topic: input.topic === undefined ? session.topic : input.topic,
      notes: input.notes === undefined ? session.notes : input.notes,
      updatedAt: new Date()
    }).where(eq(classSessions.id, session.id));
    await tx.delete(attendanceRecords).where(eq(attendanceRecords.sessionId, session.id));
    if (input.records.length) {
      await tx.insert(attendanceRecords).values(input.records.map((r) => ({ sessionId: session.id, enrollmentId: r.enrollmentId, status: r.status, recordedByUserId: auth.id })));
    }
  });
  res.json({ ok: true });
}));

attendanceRouter.get("/instances/:id/attendance/summary", asyncHandler(async (req, res) => {
  await assertCanViewInstance(param(req.params.id), req.auth!);
  const sessions = await db.select().from(classSessions).where(eq(classSessions.instanceId, param(req.params.id)));
  const sessionIds = sessions.map((s) => s.id);
  const records = sessionIds.length ? await db.select().from(attendanceRecords).where(inArray(attendanceRecords.sessionId, sessionIds)) : [];
  const present = records.filter((r) => r.status === "present").length;
  const late = records.filter((r) => r.status === "late").length;
  const absent = records.filter((r) => r.status === "absent").length;
  const excused = records.filter((r) => r.status === "excused").length;
  const counted = present + late + absent;
  const score = present * 1 + late * 0.5;
  const percent = counted ? Math.round((score / counted) * 10000) / 100 : null;
  res.json({ sessionsCount: sessions.length, recordsCount: records.length, present, late, absent, excused, countedRecords: counted, attendancePercent: percent });
}));

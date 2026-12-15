import { Router } from "express";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "../../db/index.js";
import { attendanceRecords, classSessions, enrollments } from "../../db/schema/index.js";
import { asyncHandler } from "../../lib/async-handler.js";
import { badRequest, forbidden, notFound } from "../../lib/errors.js";
import { requireAuth } from "../../middleware/auth.js";
import { assertCanViewInstance, assertTeacherAssigned, getInstanceOrThrow } from "../../lib/access.js";
import { param } from "../../lib/params.js";
import { logActivity } from "../../lib/activity.js";

export const attendanceRouter = Router();
attendanceRouter.use(requireAuth);

attendanceRouter.get("/instances/:id/attendance/sessions", asyncHandler(async (req, res) => {
  await assertCanViewInstance(param(req.params.id), req.auth!);
  const rows = await db.select().from(classSessions).where(eq(classSessions.instanceId, param(req.params.id))).orderBy(desc(classSessions.sessionDate));
  res.json({ items: rows });
}));

attendanceRouter.post("/instances/:id/attendance/sessions", asyncHandler(async (req, res) => {
  const auth = req.auth!;
  const instance = await getInstanceOrThrow(param(req.params.id));
  if (auth.role === "teacher") await assertTeacherAssigned(instance.id, auth.id);
  else if (auth.role !== "admin") throw forbidden();
  const input = z.object({
    sessionDate: z.string().min(1),
    topic: z.string().optional().nullable(),
    notes: z.string().optional().nullable(),
    records: z.array(z.object({ enrollmentId: z.string().uuid(), status: z.enum(["present", "late", "absent"]) })).default([])
  }).parse(req.body);

  const result = await db.transaction(async (tx) => {
    const [session] = await tx.insert(classSessions).values({
      instanceId: instance.id,
      sessionDate: input.sessionDate,
      topic: input.topic ?? null,
      notes: input.notes ?? null,
      createdByUserId: auth.id
    }).returning();
    if (input.records.length) {
      const enrollmentIds = new Set((await tx.select({ id: enrollments.id }).from(enrollments).where(eq(enrollments.instanceId, instance.id))).map((e) => e.id));
      for (const r of input.records) if (!enrollmentIds.has(r.enrollmentId)) throw badRequest("Attendance references an enrollment outside this instance");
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
  const records = await db.select().from(attendanceRecords).where(eq(attendanceRecords.sessionId, session.id));
  res.json({ session, records });
}));

attendanceRouter.put("/attendance/sessions/:id", asyncHandler(async (req, res) => {
  const auth = req.auth!;
  const [session] = await db.select().from(classSessions).where(eq(classSessions.id, param(req.params.id))).limit(1);
  if (!session) throw notFound("Session not found");
  if (auth.role === "teacher") await assertTeacherAssigned(session.instanceId, auth.id);
  else if (auth.role !== "admin") throw forbidden();
  const input = z.object({ topic: z.string().optional().nullable(), notes: z.string().optional().nullable(), records: z.array(z.object({ enrollmentId: z.string().uuid(), status: z.enum(["present", "late", "absent"]) })) }).parse(req.body);
  await db.transaction(async (tx) => {
    await tx.update(classSessions).set({ topic: input.topic ?? session.topic, notes: input.notes ?? session.notes, updatedAt: new Date() }).where(eq(classSessions.id, session.id));
    await tx.delete(attendanceRecords).where(eq(attendanceRecords.sessionId, session.id));
    if (input.records.length) {
      const enrollmentIds = new Set((await tx.select({ id: enrollments.id }).from(enrollments).where(eq(enrollments.instanceId, session.instanceId))).map((e) => e.id));
      for (const r of input.records) if (!enrollmentIds.has(r.enrollmentId)) throw badRequest("Attendance references an enrollment outside this instance");
      await tx.insert(attendanceRecords).values(input.records.map((r) => ({ sessionId: session.id, enrollmentId: r.enrollmentId, status: r.status, recordedByUserId: auth.id })));
    }
  });
  res.json({ ok: true });
}));

attendanceRouter.get("/instances/:id/attendance/summary", asyncHandler(async (req, res) => {
  await assertCanViewInstance(param(req.params.id), req.auth!);
  const sessions = await db.select().from(classSessions).where(eq(classSessions.instanceId, param(req.params.id)));
  const sessionIds = sessions.map((s) => s.id);
  const records = sessionIds.length ? await db.select().from(attendanceRecords) : [];
  const filtered = records.filter((r) => sessionIds.includes(r.sessionId));
  const total = filtered.length;
  const present = filtered.filter((r) => r.status === "present").length;
  const late = filtered.filter((r) => r.status === "late").length;
  const absent = filtered.filter((r) => r.status === "absent").length;
  const score = present * 1 + late * 0.5;
  const percent = total ? Math.round((score / total) * 10000) / 100 : null;
  res.json({ sessionsCount: sessions.length, recordsCount: total, present, late, absent, attendancePercent: percent });
}));

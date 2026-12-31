import { Router } from "express";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { param } from "../../lib/params.js";
import { db } from "../../db/index.js";
import { enrollments, instanceTeachers, users } from "../../db/schema/index.js";
import { asyncHandler } from "../../lib/async-handler.js";
import { badRequest, forbidden, notFound } from "../../lib/errors.js";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { getInstanceOrThrow } from "../../lib/access.js";
import { logActivity } from "../../lib/activity.js";

export const enrollmentsRouter = Router();
enrollmentsRouter.use(requireAuth);

enrollmentsRouter.get("/instances/:id/enrollments", asyncHandler(async (req, res) => {
  const instance = await getInstanceOrThrow(param(req.params.id));
  const rows = await db.select().from(enrollments).where(eq(enrollments.instanceId, instance.id));
  res.json({ items: rows });
}));

enrollmentsRouter.put("/instances/:id/enrollments", requireRole("admin"), asyncHandler(async (req, res) => {
  const instance = await getInstanceOrThrow(param(req.params.id));
  const input = z.object({ studentIds: z.array(z.string().uuid()) }).parse(req.body);
  const ids = Array.from(new Set(input.studentIds));
  await db.transaction(async (tx) => {
    await tx.delete(enrollments).where(eq(enrollments.instanceId, instance.id));
    if (ids.length) await tx.insert(enrollments).values(ids.map((studentId) => ({ instanceId: instance.id, studentId, status: "active" as const })));
  });
  await logActivity({ actorUserId: req.auth!.id, instanceId: instance.id, action: "enrollments.updated", entityType: "subject_instance", entityId: instance.id, summary: `Updated enrollments for ${instance.displayName}` });
  res.json({ ok: true });
}));

enrollmentsRouter.patch("/enrollments/:id", requireRole("admin"), asyncHandler(async (req, res) => {
  const input = z.object({ status: z.enum(["active", "withdrawn", "completed"]) }).parse(req.body);
  const [row] = await db.update(enrollments).set({ status: input.status, updatedAt: new Date() }).where(eq(enrollments.id, param(req.params.id))).returning();
  if (!row) throw notFound("Enrollment not found");
  res.json({ enrollment: row });
}));

enrollmentsRouter.put("/enrollments/:id/comment", asyncHandler(async (req, res) => {
  const auth = req.auth!;
  if (auth.role !== "teacher" && auth.role !== "admin") throw forbidden();

  const [enrollment] = await db.select().from(enrollments).where(eq(enrollments.id, param(req.params.id))).limit(1);
  if (!enrollment) throw notFound("Enrollment not found");

  if (auth.role === "teacher") {
    const [assignment] = await db
      .select({ teacherId: instanceTeachers.teacherId })
      .from(instanceTeachers)
      .where(and(eq(instanceTeachers.instanceId, enrollment.instanceId), eq(instanceTeachers.teacherId, auth.id)))
      .limit(1);
    if (!assignment) throw forbidden();
  }

  const input = z.object({ comment: z.string().max(1000).nullable() }).parse(req.body);
  const trimmed = typeof input.comment === "string" ? input.comment.trim() : null;
  const comment = trimmed ? trimmed : null;

  const [updated] = await db.update(enrollments).set({
    teacherComment: comment,
    teacherCommentAuthorUserId: comment ? auth.id : null,
    teacherCommentUpdatedAt: comment ? new Date() : null,
    updatedAt: new Date()
  }).where(eq(enrollments.id, enrollment.id)).returning();

  let authorName: string | null = null;
  if (updated.teacherCommentAuthorUserId) {
    const [author] = await db.select({ fullName: users.fullName }).from(users).where(eq(users.id, updated.teacherCommentAuthorUserId)).limit(1);
    authorName = author?.fullName ?? null;
  }

  await logActivity({
    actorUserId: auth.id,
    instanceId: enrollment.instanceId,
    action: "enrollment.comment_updated",
    entityType: "enrollment",
    entityId: enrollment.id,
    summary: comment ? "Updated student subject comment" : "Cleared student subject comment"
  });

  res.json({
    comment: {
      enrollmentId: updated.id,
      studentId: updated.studentId,
      comment: updated.teacherComment,
      authorName,
      updatedAt: updated.teacherCommentUpdatedAt ? new Date(updated.teacherCommentUpdatedAt).toISOString() : null
    }
  });
}));

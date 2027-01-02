import { Router } from "express";
import { and, desc, eq, isNotNull } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { z } from "zod";
import { param } from "../../lib/params.js";
import { db } from "../../db/index.js";
import { enrollments, instanceTeachers, studentProfiles, subjectCatalog, subjectInstances, teacherProfiles, users } from "../../db/schema/index.js";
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

enrollmentsRouter.get("/admin/comments", requireRole("admin"), asyncHandler(async (req, res) => {
  const studentId = typeof req.query.studentId === "string" ? req.query.studentId : undefined;
  const authorId = typeof req.query.authorId === "string" ? req.query.authorId : undefined;
  const instanceId = typeof req.query.instanceId === "string" ? req.query.instanceId : undefined;

  const studentUser = alias(users, "student_user");
  const authorUser = alias(users, "author_user");
  const conditions = [isNotNull(enrollments.teacherComment)];
  if (studentId) conditions.push(eq(enrollments.studentId, studentId));
  if (authorId) conditions.push(eq(enrollments.teacherCommentAuthorUserId, authorId));
  if (instanceId) conditions.push(eq(enrollments.instanceId, instanceId));

  const rows = await db
    .select({
      enrollmentId: enrollments.id,
      comment: enrollments.teacherComment,
      updatedAt: enrollments.teacherCommentUpdatedAt,
      studentId: enrollments.studentId,
      studentName: studentUser.fullName,
      studentDirectoryId: studentProfiles.directoryId,
      authorId: authorUser.id,
      authorName: authorUser.fullName,
      authorRole: authorUser.role,
      instanceId: subjectInstances.id,
      subjectName: subjectCatalog.name,
      batchLabel: subjectInstances.batchLabel,
      displayName: subjectInstances.displayName,
    })
    .from(enrollments)
    .innerJoin(studentUser, eq(studentUser.id, enrollments.studentId))
    .leftJoin(studentProfiles, eq(studentProfiles.userId, enrollments.studentId))
    .leftJoin(authorUser, eq(authorUser.id, enrollments.teacherCommentAuthorUserId))
    .innerJoin(subjectInstances, eq(subjectInstances.id, enrollments.instanceId))
    .innerJoin(subjectCatalog, eq(subjectCatalog.id, subjectInstances.subjectId))
    .where(and(...conditions))
    .orderBy(desc(enrollments.teacherCommentUpdatedAt), desc(enrollments.updatedAt));

  res.json({
    items: rows.map((row) => ({
      enrollmentId: row.enrollmentId,
      comment: row.comment ?? "",
      updatedAt: row.updatedAt ? new Date(row.updatedAt).toISOString() : null,
      student: {
        id: row.studentId,
        name: row.studentName,
        directoryId: row.studentDirectoryId ?? "—",
      },
      author: row.authorId ? { id: row.authorId, name: row.authorName ?? "Staff", role: row.authorRole ?? "teacher" } : null,
      subject: {
        id: row.instanceId,
        name: row.subjectName,
        batchLabel: row.batchLabel,
        displayName: row.displayName,
      },
    })),
  });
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

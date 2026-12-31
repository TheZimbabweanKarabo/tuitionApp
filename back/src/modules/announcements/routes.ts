import { Router } from "express";
import { and, desc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "../../db/index.js";
import { announcementRecipients, announcements, enrollments, instanceTeachers, users } from "../../db/schema/index.js";
import { asyncHandler } from "../../lib/async-handler.js";
import { forbidden, notFound } from "../../lib/errors.js";
import { requireAuth } from "../../middleware/auth.js";
import { assertCanViewInstance, assertTeacherAssigned, getInstanceOrThrow } from "../../lib/access.js";
import { param } from "../../lib/params.js";
import { logActivity } from "../../lib/activity.js";

export const announcementsRouter = Router();
announcementsRouter.use(requireAuth);

announcementsRouter.get("/instances/:id/announcements", asyncHandler(async (req, res) => {
  const { instance } = await assertCanViewInstance(param(req.params.id), req.auth!);
  const audienceFilter = req.auth!.role === "student"
    ? inArray(announcements.audience, ["all", "students"])
    : undefined;
  const where = audienceFilter
    ? and(eq(announcements.instanceId, instance.id), audienceFilter)
    : eq(announcements.instanceId, instance.id);
  const items = await db.select().from(announcements).where(where).orderBy(desc(announcements.createdAt));
  res.json({ items });
}));

announcementsRouter.post("/instances/:id/announcements", asyncHandler(async (req, res) => {
  const auth = req.auth!;
  const instance = await getInstanceOrThrow(param(req.params.id));
  if (auth.role === "teacher") await assertTeacherAssigned(instance.id, auth.id);
  else if (auth.role !== "admin") throw forbidden();
  const input = z.object({
    title: z.string().min(1),
    body: z.string().min(1),
    audience: z.enum(["all", "students", "teachers"]).default("all")
  }).parse(req.body);

  const result = await db.transaction(async (tx) => {
    const [announcement] = await tx.insert(announcements).values({
      instanceId: instance.id,
      title: input.title,
      body: input.body,
      audience: input.audience,
      postedByUserId: auth.id
    }).returning();

    const studentIds = (await tx.select({ studentId: enrollments.studentId }).from(enrollments).where(eq(enrollments.instanceId, instance.id))).map(r => r.studentId);
    const teacherIds = (await tx.select({ teacherId: instanceTeachers.teacherId }).from(instanceTeachers).where(eq(instanceTeachers.instanceId, instance.id))).map(r => r.teacherId);
    let recipientIds: string[] = [];
    if (input.audience === "all" || input.audience === "students") recipientIds.push(...studentIds);
    if (input.audience === "all" || input.audience === "teachers") recipientIds.push(...teacherIds);
    recipientIds = Array.from(new Set(recipientIds));
    if (recipientIds.length) await tx.insert(announcementRecipients).values(recipientIds.map((userId) => ({ announcementId: announcement.id, userId })));
    return { announcement, recipientCount: recipientIds.length };
  });

  await logActivity({ actorUserId: auth.id, instanceId: instance.id, action: "announcement.created", entityType: "announcement", entityId: result.announcement.id, summary: `Posted announcement "${result.announcement.title}"` });
  res.status(201).json(result);
}));

announcementsRouter.get("/me/notifications", asyncHandler(async (req, res) => {
  const rows = await db.select({ recipient: announcementRecipients, announcement: announcements })
    .from(announcementRecipients)
    .innerJoin(announcements, eq(announcements.id, announcementRecipients.announcementId))
    .where(eq(announcementRecipients.userId, req.auth!.id))
    .orderBy(desc(announcements.createdAt));
  res.json({ items: rows });
}));

announcementsRouter.post("/me/notifications/:id/read", asyncHandler(async (req, res) => {
  const [row] = await db.update(announcementRecipients).set({ readAt: new Date() })
    .where(and(eq(announcementRecipients.id, param(req.params.id)), eq(announcementRecipients.userId, req.auth!.id)))
    .returning();
  if (!row) throw notFound("Notification not found");
  res.json({ notification: row });
}));

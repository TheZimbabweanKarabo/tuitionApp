import { Router } from "express";
import { and, desc, eq, ilike, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { param } from "../../lib/params.js";
import { db } from "../../db/index.js";
import { enrollments, instanceTeachers, subjectCatalog, subjectInstanceTags, subjectInstances, users, teacherProfiles } from "../../db/schema/index.js";
import { asyncHandler } from "../../lib/async-handler.js";
import { badRequest, notFound } from "../../lib/errors.js";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { assertCanViewInstance, assertTeacherAssigned, getInstanceOrThrow } from "../../lib/access.js";
import { logActivity } from "../../lib/activity.js";

export const subjectsRouter = Router();
subjectsRouter.use(requireAuth);

const catalogSchema = z.object({
  departmentId: z.string().uuid().optional().nullable(),
  code: z.string().min(1),
  name: z.string().min(1),
  description: z.string().optional().nullable()
});

const instanceSchema = z.object({
  subjectId: z.string().uuid(),
  academicYear: z.string().min(1),
  term: z.string().min(1),
  batchLabel: z.string().min(1),
  displayName: z.string().min(1),
  welcomeNote: z.string().optional().nullable(),
  iconKey: z.string().optional().nullable(),
  colorKey: z.string().optional().nullable(),
  scheduleLabel: z.string().optional().nullable(),
  status: z.enum(["open", "locked"]).default("open"),
  tags: z.array(z.string().min(1)).default([]),
  teacherIds: z.array(z.string().uuid()).default([]),
  leadTeacherId: z.string().uuid().optional().nullable(),
  studentIds: z.array(z.string().uuid()).default([])
});

subjectsRouter.get("/catalog", asyncHandler(async (req, res) => {
  const q = typeof req.query.q === "string" ? req.query.q : undefined;
  const rows = await db.select().from(subjectCatalog).where(q ? ilike(subjectCatalog.name, `%${q}%`) : undefined).orderBy(subjectCatalog.name);
  res.json({ items: rows });
}));

subjectsRouter.post("/catalog", requireRole("admin"), asyncHandler(async (req, res) => {
  const input = catalogSchema.parse(req.body);
  const [row] = await db.insert(subjectCatalog).values({ ...input, description: input.description ?? null, departmentId: input.departmentId ?? null }).returning();
  res.status(201).json({ subject: row });
}));

subjectsRouter.patch("/catalog/:id", requireRole("admin"), asyncHandler(async (req, res) => {
  const input = catalogSchema.partial().parse(req.body);
  const [row] = await db.update(subjectCatalog).set({ ...input, updatedAt: new Date() }).where(eq(subjectCatalog.id, param(req.params.id))).returning();
  if (!row) throw notFound("Subject not found");
  res.json({ subject: row });
}));

subjectsRouter.get("/instances", asyncHandler(async (req, res) => {
  const auth = req.auth!;
  let rows;
  if (auth.role === "admin") {
    rows = await db.select({ instance: subjectInstances, subject: subjectCatalog }).from(subjectInstances).innerJoin(subjectCatalog, eq(subjectCatalog.id, subjectInstances.subjectId)).orderBy(desc(subjectInstances.createdAt));
  } else if (auth.role === "teacher") {
    rows = await db.select({ instance: subjectInstances, subject: subjectCatalog })
      .from(instanceTeachers)
      .innerJoin(subjectInstances, eq(subjectInstances.id, instanceTeachers.instanceId))
      .innerJoin(subjectCatalog, eq(subjectCatalog.id, subjectInstances.subjectId))
      .where(eq(instanceTeachers.teacherId, auth.id))
      .orderBy(desc(subjectInstances.createdAt));
  } else {
    rows = await db.select({ instance: subjectInstances, subject: subjectCatalog })
      .from(enrollments)
      .innerJoin(subjectInstances, eq(subjectInstances.id, enrollments.instanceId))
      .innerJoin(subjectCatalog, eq(subjectCatalog.id, subjectInstances.subjectId))
      .where(and(eq(enrollments.studentId, auth.id), eq(enrollments.status, "active")))
      .orderBy(desc(subjectInstances.createdAt));
  }
  res.json({ items: rows });
}));

subjectsRouter.post("/instances", requireRole("admin"), asyncHandler(async (req, res) => {
  const input = instanceSchema.parse(req.body);
  if (input.leadTeacherId && !input.teacherIds.includes(input.leadTeacherId)) input.teacherIds.push(input.leadTeacherId);
  const created = await db.transaction(async (tx) => {
    const [instance] = await tx.insert(subjectInstances).values({
      subjectId: input.subjectId,
      academicYear: input.academicYear,
      term: input.term,
      batchLabel: input.batchLabel,
      displayName: input.displayName,
      welcomeNote: input.welcomeNote ?? null,
      iconKey: input.iconKey ?? null,
      colorKey: input.colorKey ?? null,
      scheduleLabel: input.scheduleLabel ?? null,
      status: input.status,
      createdByUserId: req.auth!.id
    }).returning();
    if (input.tags.length) await tx.insert(subjectInstanceTags).values(input.tags.map((tag) => ({ instanceId: instance.id, tag })));
    if (input.teacherIds.length) await tx.insert(instanceTeachers).values(input.teacherIds.map((teacherId) => ({ instanceId: instance.id, teacherId, isLead: teacherId === input.leadTeacherId })));
    if (input.studentIds.length) await tx.insert(enrollments).values(input.studentIds.map((studentId) => ({ instanceId: instance.id, studentId })));
    return instance;
  });
  await logActivity({ actorUserId: req.auth!.id, instanceId: created.id, action: "subject_instance.created", entityType: "subject_instance", entityId: created.id, summary: `Created subject instance ${created.displayName}` });
  res.status(201).json({ instance: created });
}));

subjectsRouter.get("/instances/:id", asyncHandler(async (req, res) => {
  const auth = req.auth!;
  const { instance } = await assertCanViewInstance(param(req.params.id), auth);
  const [subject] = await db.select().from(subjectCatalog).where(eq(subjectCatalog.id, instance.subjectId)).limit(1);
  const tags = await db.select().from(subjectInstanceTags).where(eq(subjectInstanceTags.instanceId, instance.id));
  const teachers = await db.select({ assignment: instanceTeachers, user: users, profile: teacherProfiles })
    .from(instanceTeachers).innerJoin(users, eq(users.id, instanceTeachers.teacherId)).leftJoin(teacherProfiles, eq(teacherProfiles.userId, users.id))
    .where(eq(instanceTeachers.instanceId, instance.id));
  const enrollmentRows = auth.role === "student"
    ? await db.select().from(enrollments).where(and(eq(enrollments.instanceId, instance.id), eq(enrollments.studentId, auth.id)))
    : await db.select().from(enrollments).where(eq(enrollments.instanceId, instance.id));
  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(enrollments).where(eq(enrollments.instanceId, instance.id));
  res.json({ instance, subject, tags, teachers: teachers.map(t => ({ ...t.assignment, teacher: { id: t.user.id, fullName: t.user.fullName, email: t.user.email }, profile: t.profile })), enrollments: enrollmentRows, enrollmentCount: count });
}));

subjectsRouter.patch("/instances/:id", asyncHandler(async (req, res) => {
  const auth = req.auth!;
  const instance = await getInstanceOrThrow(param(req.params.id));
  if (auth.role === "teacher") await assertTeacherAssigned(instance.id, auth.id);
  else if (auth.role !== "admin") throw badRequest("Not allowed");

  const input = z.object({
    displayName: z.string().min(1).optional(),
    welcomeNote: z.string().optional().nullable(),
    iconKey: z.string().optional().nullable(),
    colorKey: z.string().optional().nullable(),
    scheduleLabel: z.string().optional().nullable(),
    status: z.enum(["open", "locked"]).optional(),
    academicYear: z.string().optional(),
    term: z.string().optional(),
    batchLabel: z.string().optional(),
    tags: z.array(z.string().min(1)).optional()
  }).parse(req.body);

  const updated = await db.transaction(async (tx) => {
    const patch: any = { updatedAt: new Date() };
    for (const k of ["displayName","welcomeNote","iconKey","colorKey","scheduleLabel","status","academicYear","term","batchLabel"] as const) {
      if (input[k] !== undefined) patch[k] = input[k];
    }
    const [row] = await tx.update(subjectInstances).set(patch).where(eq(subjectInstances.id, instance.id)).returning();
    if (input.tags) {
      await tx.delete(subjectInstanceTags).where(eq(subjectInstanceTags.instanceId, instance.id));
      if (input.tags.length) await tx.insert(subjectInstanceTags).values(input.tags.map((tag) => ({ instanceId: instance.id, tag })));
    }
    return row;
  });
  await logActivity({ actorUserId: auth.id, instanceId: instance.id, action: "subject_instance.updated", entityType: "subject_instance", entityId: instance.id, summary: `Updated subject instance ${updated.displayName}` });
  res.json({ instance: updated });
}));

subjectsRouter.put("/instances/:id/teachers", requireRole("admin"), asyncHandler(async (req, res) => {
  const instance = await getInstanceOrThrow(param(req.params.id));
  const input = z.object({ teacherIds: z.array(z.string().uuid()), leadTeacherId: z.string().uuid().nullable().optional() }).parse(req.body);
  const teacherIds = Array.from(new Set(input.teacherIds));
  if (input.leadTeacherId && !teacherIds.includes(input.leadTeacherId)) teacherIds.push(input.leadTeacherId);
  await db.transaction(async (tx) => {
    await tx.delete(instanceTeachers).where(eq(instanceTeachers.instanceId, instance.id));
    if (teacherIds.length) await tx.insert(instanceTeachers).values(teacherIds.map((teacherId) => ({ instanceId: instance.id, teacherId, isLead: teacherId === (input.leadTeacherId ?? null) })));
  });
  await logActivity({ actorUserId: req.auth!.id, instanceId: instance.id, action: "subject_instance.teachers_assigned", entityType: "subject_instance", entityId: instance.id, summary: `Updated teachers for ${instance.displayName}` });
  res.json({ ok: true });
}));

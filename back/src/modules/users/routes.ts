import { Router } from "express";
import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { z } from "zod";
import { param } from "../../lib/params.js";
import { db } from "../../db/index.js";
import { adminProfiles, enrollments, instanceTeachers, sessions, studentProfiles, subjectInstances, teacherProfiles, users } from "../../db/schema/index.js";
import { asyncHandler } from "../../lib/async-handler.js";
import { badRequest, conflict, notFound } from "../../lib/errors.js";
import { hashPassword } from "../../lib/password.js";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { logActivity } from "../../lib/activity.js";

export const usersRouter = Router();
usersRouter.use(requireAuth, requireRole("admin"));

const createUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  fullName: z.string().min(1),
  role: z.enum(["admin", "teacher", "student"]),
  status: z.enum(["active", "closed", "archived"]).default("active"),
  directoryId: z.string().min(1),
  departmentId: z.string().uuid().optional().nullable(),
  gradeLevel: z.string().optional().nullable(),
  form: z.string().optional().nullable(),
  title: z.string().optional().nullable()
});

const updateUserSchema = createUserSchema.partial().extend({ password: z.string().min(8).optional() });

usersRouter.get("/", asyncHandler(async (req, res) => {
  const role = typeof req.query.role === "string" ? req.query.role : undefined;
  const q = typeof req.query.q === "string" ? req.query.q : undefined;
  const where = [
    role ? eq(users.role, role as any) : undefined,
    q ? or(ilike(users.fullName, `%${q}%`), ilike(users.email, `%${q}%`)) : undefined
  ].filter(Boolean) as any[];
  const rows = await db.select().from(users).where(where.length ? and(...where) : undefined).orderBy(desc(users.createdAt));
  res.json({ items: rows.map(({ passwordHash, ...u }) => u) });
}));

usersRouter.post("/", asyncHandler(async (req, res) => {
  const input = createUserSchema.parse(req.body);
  const email = input.email.toLowerCase();
  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (existing) throw conflict("Email already exists");
  const result = await db.transaction(async (tx) => {
    const [user] = await tx.insert(users).values({
      email,
      passwordHash: await hashPassword(input.password),
      fullName: input.fullName,
      role: input.role,
      status: input.status
    }).returning();
    if (input.role === "admin") {
      await tx.insert(adminProfiles).values({ userId: user.id, directoryId: input.directoryId, title: input.title ?? null });
    } else if (input.role === "teacher") {
      await tx.insert(teacherProfiles).values({ userId: user.id, directoryId: input.directoryId, departmentId: input.departmentId ?? null });
    } else {
      await tx.insert(studentProfiles).values({ userId: user.id, directoryId: input.directoryId, gradeLevel: input.gradeLevel ?? null, form: input.form ?? null });
    }
    return user;
  });
  await logActivity({ actorUserId: req.auth!.id, action: "user.created", entityType: "user", entityId: result.id, summary: `Created ${result.role} account ${result.fullName}` });
  const { passwordHash, ...safe } = result;
  res.status(201).json({ user: safe });
}));

usersRouter.get("/:id", asyncHandler(async (req, res) => {
  const [user] = await db.select().from(users).where(eq(users.id, param(req.params.id))).limit(1);
  if (!user) throw notFound("User not found");
  const [admin] = await db.select().from(adminProfiles).where(eq(adminProfiles.userId, user.id)).limit(1);
  const [teacher] = await db.select().from(teacherProfiles).where(eq(teacherProfiles.userId, user.id)).limit(1);
  const [student] = await db.select().from(studentProfiles).where(eq(studentProfiles.userId, user.id)).limit(1);
  const { passwordHash, ...safe } = user;
  res.json({ user: safe, profile: admin ?? teacher ?? student ?? null });
}));

usersRouter.patch("/:id", asyncHandler(async (req, res) => {
  const input = updateUserSchema.parse(req.body);
  const [existing] = await db.select().from(users).where(eq(users.id, param(req.params.id))).limit(1);
  if (!existing) throw notFound("User not found");
  await db.transaction(async (tx) => {
    const patch: any = { updatedAt: new Date() };
    if (input.email) patch.email = input.email.toLowerCase();
    if (input.fullName) patch.fullName = input.fullName;
    if (input.status) patch.status = input.status;
    if (input.password) patch.passwordHash = await hashPassword(input.password);
    await tx.update(users).set(patch).where(eq(users.id, existing.id));

    if (existing.role === "admin") {
      await tx.update(adminProfiles).set({ directoryId: input.directoryId ?? undefined, title: input.title ?? undefined, updatedAt: new Date() }).where(eq(adminProfiles.userId, existing.id));
    } else if (existing.role === "teacher") {
      await tx.update(teacherProfiles).set({ directoryId: input.directoryId ?? undefined, departmentId: input.departmentId === undefined ? undefined : input.departmentId, updatedAt: new Date() }).where(eq(teacherProfiles.userId, existing.id));
    } else {
      await tx.update(studentProfiles).set({ directoryId: input.directoryId ?? undefined, gradeLevel: input.gradeLevel ?? undefined, form: input.form ?? undefined, updatedAt: new Date() }).where(eq(studentProfiles.userId, existing.id));
    }

    if (input.status && input.status !== "active") {
      await tx.update(sessions).set({ revokedAt: new Date() }).where(eq(sessions.userId, existing.id));
    }
  });
  const [updated] = await db.select().from(users).where(eq(users.id, existing.id)).limit(1);
  const { passwordHash, ...safe } = updated;
  await logActivity({ actorUserId: req.auth!.id, action: "user.updated", entityType: "user", entityId: updated.id, summary: `Updated account ${updated.fullName}` });
  res.json({ user: safe });
}));

usersRouter.post("/:id/status", asyncHandler(async (req, res) => {
  const { status } = z.object({ status: z.enum(["active", "closed", "archived"]) }).parse(req.body);
  const [user] = await db.select().from(users).where(eq(users.id, param(req.params.id))).limit(1);
  if (!user) throw notFound("User not found");
  await db.transaction(async (tx) => {
    await tx.update(users).set({ status, updatedAt: new Date() }).where(eq(users.id, user.id));
    if (status !== "active") {
      await tx.update(sessions).set({ revokedAt: new Date() }).where(eq(sessions.userId, user.id));
    }
  });
  await logActivity({ actorUserId: req.auth!.id, action: "user.status_changed", entityType: "user", entityId: user.id, summary: `Set ${user.fullName} status to ${status}` });
  res.json({ ok: true });
}));

usersRouter.get("/:id/teacher-instances", asyncHandler(async (req, res) => {
  const rows = await db.select({ assignment: instanceTeachers, instance: subjectInstances })
    .from(instanceTeachers)
    .innerJoin(subjectInstances, eq(subjectInstances.id, instanceTeachers.instanceId))
    .where(eq(instanceTeachers.teacherId, param(req.params.id)));
  res.json({ items: rows });
}));

usersRouter.get("/:id/enrollments", asyncHandler(async (req, res) => {
  const rows = await db.select({ enrollment: enrollments, instance: subjectInstances })
    .from(enrollments)
    .innerJoin(subjectInstances, eq(subjectInstances.id, enrollments.instanceId))
    .where(eq(enrollments.studentId, param(req.params.id)));
  res.json({ items: rows });
}));

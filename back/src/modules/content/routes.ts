import { Router } from "express";
import { and, desc, eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { param } from "../../lib/params.js";
import { db } from "../../db/index.js";
import { assessments, assignmentDetails, assignmentSubmissions, courseMaterials, enrollments, storedFiles } from "../../db/schema/index.js";
import { asyncHandler } from "../../lib/async-handler.js";
import { badRequest, forbidden, notFound } from "../../lib/errors.js";
import { requireAuth } from "../../middleware/auth.js";
import { assertCanViewInstance, assertTeacherAssigned, getInstanceOrThrow } from "../../lib/access.js";
import { env } from "../../config/env.js";
import { requireSupabase } from "../../storage/supabase.js";
import { logActivity } from "../../lib/activity.js";

export const contentRouter = Router();
contentRouter.use(requireAuth);

const materialSchema = z.object({
  type: z.enum(["note", "resource"]),
  title: z.string().min(1),
  body: z.string().optional().nullable(),
  fileId: z.string().uuid().optional().nullable()
});

const registerFileSchema = z.object({
  bucket: z.string().optional(),
  objectPath: z.string().min(1),
  originalName: z.string().min(1),
  mimeType: z.string().min(1),
  sizeBytes: z.number().int().positive().max(25 * 1024 * 1024),
  purpose: z.enum(["material", "assignment_attachment", "submission", "avatar", "other"])
});

contentRouter.post("/files/upload-url", asyncHandler(async (req, res) => {
  const input = z.object({
    fileName: z.string().min(1),
    mimeType: z.string().min(1),
    sizeBytes: z.number().int().positive().max(25 * 1024 * 1024),
    purpose: z.enum(["material", "assignment_attachment", "submission", "avatar", "other"])
  }).parse(req.body);

  const allowed = new Set([
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.ms-powerpoint",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "image/png",
    "image/jpeg",
    "image/webp",
    "application/zip",
    "application/x-zip-compressed"
  ]);
  if (!allowed.has(input.mimeType)) throw badRequest("Unsupported file type");

  const safeName = input.fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
  const objectPath = `${input.purpose}/${req.auth!.id}/${Date.now()}-${randomUUID()}-${safeName}`;
  const supabase = requireSupabase();
  const { data, error } = await supabase.storage.from(env.SUPABASE_STORAGE_BUCKET).createSignedUploadUrl(objectPath);
  if (error || !data) throw badRequest(`Could not create upload URL: ${error?.message ?? "unknown error"}`);

  res.json({
    bucket: env.SUPABASE_STORAGE_BUCKET,
    objectPath,
    token: data.token,
    signedUrl: data.signedUrl
  });
}));

contentRouter.post("/files", asyncHandler(async (req, res) => {
  const input = registerFileSchema.parse(req.body);
  const [file] = await db.insert(storedFiles).values({
    bucket: input.bucket ?? env.SUPABASE_STORAGE_BUCKET,
    objectPath: input.objectPath,
    originalName: input.originalName,
    mimeType: input.mimeType,
    sizeBytes: input.sizeBytes,
    purpose: input.purpose,
    uploadedByUserId: req.auth!.id
  }).returning();
  res.status(201).json({ file });
}));

contentRouter.get("/files/:id", asyncHandler(async (req, res) => {
  const [file] = await db.select().from(storedFiles).where(eq(storedFiles.id, param(req.params.id))).limit(1);
  if (!file) throw notFound("File not found");
  res.json({ file });
}));

async function assertFileReadable(fileId: string, auth: { id: string; role: "admin" | "teacher" | "student" }) {
  const [file] = await db.select().from(storedFiles).where(eq(storedFiles.id, fileId)).limit(1);
  if (!file) throw notFound("File not found");

  const [material] = await db.select().from(courseMaterials).where(eq(courseMaterials.fileId, fileId)).limit(1);
  if (material) {
    await assertCanViewInstance(material.instanceId, auth);
    return { file, instanceId: material.instanceId, kind: "material" as const, material, assignment: null };
  }

  const [assignment] = await db.select({ assessment: assessments, detail: assignmentDetails })
    .from(assignmentDetails)
    .innerJoin(assessments, eq(assessments.id, assignmentDetails.assessmentId))
    .where(eq(assignmentDetails.attachmentFileId, fileId))
    .limit(1);
  if (assignment) {
    await assertCanViewInstance(assignment.assessment.instanceId, auth);
    return { file, instanceId: assignment.assessment.instanceId, kind: "assignment_attachment" as const, material: null, assignment };
  }

  const [submission] = await db.select({ submission: assignmentSubmissions, assessment: assessments, enrollment: enrollments })
    .from(assignmentSubmissions)
    .innerJoin(assessments, eq(assessments.id, assignmentSubmissions.assessmentId))
    .innerJoin(enrollments, eq(enrollments.id, assignmentSubmissions.enrollmentId))
    .where(eq(assignmentSubmissions.fileId, fileId))
    .limit(1);
  if (submission) {
    if (auth.role === "admin") return { file, instanceId: submission.assessment.instanceId, kind: "submission" as const, material: null, assignment: null };
    if (auth.role === "teacher") {
      await assertTeacherAssigned(submission.assessment.instanceId, auth.id);
      return { file, instanceId: submission.assessment.instanceId, kind: "submission" as const, material: null, assignment: null };
    }
    if (submission.enrollment.studentId !== auth.id) throw forbidden("You cannot access this file");
    return { file, instanceId: submission.assessment.instanceId, kind: "submission" as const, material: null, assignment: null };
  }

  if (auth.role === "admin" || file.uploadedByUserId === auth.id) return { file, instanceId: null, kind: "orphan" as const, material: null, assignment: null };
  throw forbidden("You cannot access this file");
}

async function deleteStoredFileIfUnreferenced(fileId: string) {
  const [file] = await db.select().from(storedFiles).where(eq(storedFiles.id, fileId)).limit(1);
  if (!file) return;
  const [matRef] = await db.select({ id: courseMaterials.id }).from(courseMaterials).where(eq(courseMaterials.fileId, fileId)).limit(1);
  const [assignRef] = await db.select({ id: assignmentDetails.assessmentId }).from(assignmentDetails).where(eq(assignmentDetails.attachmentFileId, fileId)).limit(1);
  const [subRef] = await db.select({ id: assignmentSubmissions.id }).from(assignmentSubmissions).where(eq(assignmentSubmissions.fileId, fileId)).limit(1);
  if (matRef || assignRef || subRef) return;
  const supabase = requireSupabase();
  const { error } = await supabase.storage.from(file.bucket).remove([file.objectPath]);
  if (error) throw badRequest(`Could not delete file from storage: ${error.message}`);
  await db.delete(storedFiles).where(eq(storedFiles.id, fileId));
}

contentRouter.get("/files/:id/download", asyncHandler(async (req, res) => {
  const { file } = await assertFileReadable(param(req.params.id), req.auth!);
  const supabase = requireSupabase();
  const { data, error } = await supabase.storage.from(file.bucket).createSignedUrl(file.objectPath, 60 * 10, { download: file.originalName });
  if (error || !data) throw badRequest(`Could not create download URL: ${error?.message ?? "unknown error"}`);
  res.json({ url: data.signedUrl, file });
}));

contentRouter.delete("/files/:id", asyncHandler(async (req, res) => {
  const auth = req.auth!;
  const [file] = await db.select().from(storedFiles).where(eq(storedFiles.id, param(req.params.id))).limit(1);
  if (!file) throw notFound("File not found");

  const [material] = await db.select().from(courseMaterials).where(eq(courseMaterials.fileId, file.id)).limit(1);
  const [assignment] = await db.select({ assessment: assessments, detail: assignmentDetails })
    .from(assignmentDetails)
    .innerJoin(assessments, eq(assessments.id, assignmentDetails.assessmentId))
    .where(eq(assignmentDetails.attachmentFileId, file.id))
    .limit(1);

  if (!material && !assignment) {
    if (auth.role !== "admin" && file.uploadedByUserId !== auth.id) throw forbidden();
  } else if (material) {
    if (auth.role === "teacher") await assertTeacherAssigned(material.instanceId, auth.id);
    else if (auth.role !== "admin") throw forbidden();
  } else if (assignment) {
    if (auth.role === "teacher") await assertTeacherAssigned(assignment.assessment.instanceId, auth.id);
    else if (auth.role !== "admin") throw forbidden();
  }

  if (material) {
    await db.update(courseMaterials).set({ fileId: null, updatedAt: new Date() }).where(eq(courseMaterials.id, material.id));
  }
  if (assignment) {
    await db.update(assignmentDetails).set({ attachmentFileId: null }).where(eq(assignmentDetails.assessmentId, assignment.assessment.id));
  }

  await deleteStoredFileIfUnreferenced(file.id);
  await logActivity({
    actorUserId: auth.id,
    instanceId: material?.instanceId ?? assignment?.assessment.instanceId ?? null,
    action: "file.deleted",
    entityType: "stored_file",
    entityId: file.id,
    summary: `Deleted file "${file.originalName}"`
  });
  res.status(204).send();
}));

contentRouter.get("/instances/:id/materials", asyncHandler(async (req, res) => {
  await assertCanViewInstance(param(req.params.id), req.auth!);
  const items = await db.select().from(courseMaterials)
    .where(eq(courseMaterials.instanceId, param(req.params.id)))
    .orderBy(desc(courseMaterials.publishedAt));
  res.json({ items });
}));

contentRouter.post("/instances/:id/materials", asyncHandler(async (req, res) => {
  const auth = req.auth!;
  const instance = await getInstanceOrThrow(param(req.params.id));
  if (auth.role === "teacher") await assertTeacherAssigned(instance.id, auth.id);
  else if (auth.role !== "admin") throw forbidden();

  const input = materialSchema.parse(req.body);
  const [row] = await db.insert(courseMaterials).values({
    instanceId: instance.id,
    type: input.type,
    title: input.title,
    body: input.body ?? null,
    fileId: input.fileId ?? null,
    createdByUserId: auth.id
  }).returning();
  await logActivity({ actorUserId: auth.id, instanceId: instance.id, action: "material.created", entityType: "course_material", entityId: row.id, summary: `Posted material "${row.title}"` });
  res.status(201).json({ material: row });
}));

contentRouter.patch("/materials/:id", asyncHandler(async (req, res) => {
  const [existing] = await db.select().from(courseMaterials).where(eq(courseMaterials.id, param(req.params.id))).limit(1);
  if (!existing) throw notFound("Material not found");
  const auth = req.auth!;
  if (auth.role === "teacher") await assertTeacherAssigned(existing.instanceId, auth.id);
  else if (auth.role !== "admin") throw forbidden();

  const input = materialSchema.partial().parse(req.body);
  const [row] = await db.update(courseMaterials).set({ ...input, updatedAt: new Date() }).where(eq(courseMaterials.id, existing.id)).returning();
  res.json({ material: row });
}));

contentRouter.delete("/materials/:id", asyncHandler(async (req, res) => {
  const [existing] = await db.select().from(courseMaterials).where(eq(courseMaterials.id, param(req.params.id))).limit(1);
  if (!existing) throw notFound("Material not found");
  const auth = req.auth!;
  if (auth.role === "teacher") await assertTeacherAssigned(existing.instanceId, auth.id);
  else if (auth.role !== "admin") throw forbidden();
  await db.delete(courseMaterials).where(eq(courseMaterials.id, existing.id));
  if (existing.fileId) await deleteStoredFileIfUnreferenced(existing.fileId);
  await logActivity({
    actorUserId: auth.id,
    instanceId: existing.instanceId,
    action: "material.deleted",
    entityType: "course_material",
    entityId: existing.id,
    summary: `Deleted material "${existing.title}"`
  });
  res.status(204).send();
}));

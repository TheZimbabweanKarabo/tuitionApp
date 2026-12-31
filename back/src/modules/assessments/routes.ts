import { Router } from "express";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "../../db/index.js";
import { assessmentScores, assessmentWeightSets, assessmentWeights, assessments, assignmentDetails, assignmentSubmissions, enrollments, storedFiles } from "../../db/schema/index.js";
import { asyncHandler } from "../../lib/async-handler.js";
import { badRequest, forbidden, notFound } from "../../lib/errors.js";
import { requireAuth } from "../../middleware/auth.js";
import { assertCanViewInstance, assertStudentEnrolledAndOpen, assertTeacherAssigned, getInstanceOrThrow } from "../../lib/access.js";
import { param } from "../../lib/params.js";
import { calculateInstanceAverages, normalizeWeights } from "./service.js";
import { logActivity } from "../../lib/activity.js";

export const assessmentsRouter = Router();
assessmentsRouter.use(requireAuth);

const assessmentSchema = z.object({
  type: z.enum(["exam", "quiz", "assignment", "other"]),
  title: z.string().min(1),
  maxScore: z.number().int().positive().default(100),
  instructions: z.string().optional().nullable(),
  dueAt: z.string().datetime().optional().nullable(),
  attachmentFileId: z.string().uuid().optional().nullable()
});

assessmentsRouter.get("/instances/:id/assessments", asyncHandler(async (req, res) => {
  await assertCanViewInstance(param(req.params.id), req.auth!);
  const rows = await db.select({ assessment: assessments, assignment: assignmentDetails })
    .from(assessments)
    .leftJoin(assignmentDetails, eq(assignmentDetails.assessmentId, assessments.id))
    .where(eq(assessments.instanceId, param(req.params.id)))
    .orderBy(desc(assessments.createdAt));
  res.json({ items: rows });
}));

assessmentsRouter.post("/instances/:id/assessments", asyncHandler(async (req, res) => {
  const auth = req.auth!;
  const instance = await getInstanceOrThrow(param(req.params.id));
  if (auth.role === "teacher") await assertTeacherAssigned(instance.id, auth.id);
  else if (auth.role !== "admin") throw forbidden();

  const input = assessmentSchema.parse(req.body);
  if (input.type === "assignment" && !input.dueAt) throw badRequest("Assignment due date is required");

  const result = await db.transaction(async (tx) => {
    const [assessment] = await tx.insert(assessments).values({
      instanceId: instance.id,
      type: input.type,
      title: input.title,
      maxScore: input.maxScore,
      createdByUserId: auth.id
    }).returning();
    let assignment = null;
    if (input.type === "assignment") {
      [assignment] = await tx.insert(assignmentDetails).values({
        assessmentId: assessment.id,
        instructions: input.instructions ?? null,
        dueAt: new Date(input.dueAt!),
        attachmentFileId: input.attachmentFileId ?? null
      }).returning();
    }
    return { assessment, assignment };
  });
  await logActivity({ actorUserId: auth.id, instanceId: instance.id, action: "assessment.created", entityType: "assessment", entityId: result.assessment.id, summary: `Created assessment "${result.assessment.title}"` });
  res.status(201).json(result);
}));

assessmentsRouter.get("/instances/:id/weights", asyncHandler(async (req, res) => {
  await assertCanViewInstance(param(req.params.id), req.auth!);
  const [set] = await db.select().from(assessmentWeightSets)
    .where(and(eq(assessmentWeightSets.instanceId, param(req.params.id)), eq(assessmentWeightSets.status, "published")))
    .orderBy(desc(assessmentWeightSets.submittedAt)).limit(1);
  const weights = set ? await db.select().from(assessmentWeights).where(eq(assessmentWeights.weightSetId, set.id)) : [];
  res.json({ set, weights: weights.map((w) => ({ ...w, weightPercent: w.weightBasisPoints / 100 })) });
}));

assessmentsRouter.put("/instances/:id/weights", asyncHandler(async (req, res) => {
  const auth = req.auth!;
  const instance = await getInstanceOrThrow(param(req.params.id));
  if (auth.role === "teacher") await assertTeacherAssigned(instance.id, auth.id);
  else if (auth.role !== "admin") throw forbidden();

  const input = z.object({ weights: z.array(z.object({ assessmentId: z.string().uuid(), weight: z.number() })) }).parse(req.body);
  const rows = normalizeWeights(input.weights);
  const instanceAssessments = await db.select({ id: assessments.id }).from(assessments).where(eq(assessments.instanceId, instance.id));
  const allowed = new Set(instanceAssessments.map((a) => a.id));
  for (const r of rows) if (!allowed.has(r.assessmentId)) throw badRequest("Weight references an assessment outside this instance");
  if (rows.length !== instanceAssessments.length) throw badRequest("All assessments in the instance must be assigned a weight");

  const saved = await db.transaction(async (tx) => {
    // Mark prior published sets as historical by keeping them but only latest published is used.
    const [set] = await tx.insert(assessmentWeightSets).values({
      instanceId: instance.id,
      status: "published",
      submittedByUserId: auth.id,
      submittedAt: new Date()
    }).returning();
    await tx.insert(assessmentWeights).values(rows.map((r) => ({ weightSetId: set.id, assessmentId: r.assessmentId, weightBasisPoints: r.weightBasisPoints })));
    return set;
  });

  const averages = await calculateInstanceAverages(instance.id);
  await logActivity({ actorUserId: auth.id, instanceId: instance.id, action: "assessment_weights.submitted", entityType: "assessment_weight_set", entityId: saved.id, summary: `Submitted assessment weights for ${instance.displayName}` });
  res.json({ set: saved, averages });
}));

assessmentsRouter.get("/instances/:id/grades", asyncHandler(async (req, res) => {
  await assertCanViewInstance(param(req.params.id), req.auth!);
  const assessmentRows = await db.select().from(assessments).where(eq(assessments.instanceId, param(req.params.id)));
  const ids = assessmentRows.map((a) => a.id);
  const scores = ids.length ? await db.select().from(assessmentScores) : [];
  const filtered = scores.filter((s) => ids.includes(s.assessmentId));
  const averages = await calculateInstanceAverages(param(req.params.id));
  res.json({ assessments: assessmentRows, scores: filtered, averages });
}));

assessmentsRouter.put("/assessments/:id/scores", asyncHandler(async (req, res) => {
  const auth = req.auth!;
  const [assessment] = await db.select().from(assessments).where(eq(assessments.id, param(req.params.id))).limit(1);
  if (!assessment) throw notFound("Assessment not found");
  const instance = await getInstanceOrThrow(assessment.instanceId);
  if (auth.role === "teacher") await assertTeacherAssigned(instance.id, auth.id);
  else if (auth.role !== "admin") throw forbidden();

  const input = z.object({ scores: z.array(z.object({ enrollmentId: z.string().uuid(), score: z.number().int().min(0).nullable() })) }).parse(req.body);
  const enrollmentRows = await db.select().from(enrollments).where(eq(enrollments.instanceId, instance.id));
  const enrollmentIds = new Set(enrollmentRows.map((e) => e.id));
  for (const s of input.scores) {
    if (!enrollmentIds.has(s.enrollmentId)) throw badRequest("Score references an enrollment outside this instance");
    if (s.score !== null && s.score > assessment.maxScore) throw badRequest(`Score cannot exceed max score (${assessment.maxScore})`);
  }

  await db.transaction(async (tx) => {
    for (const s of input.scores) {
      if (s.score === null) {
        await tx.delete(assessmentScores).where(and(eq(assessmentScores.assessmentId, assessment.id), eq(assessmentScores.enrollmentId, s.enrollmentId)));
        continue;
      }
      const [existing] = await tx.select({ id: assessmentScores.id }).from(assessmentScores)
        .where(and(eq(assessmentScores.assessmentId, assessment.id), eq(assessmentScores.enrollmentId, s.enrollmentId))).limit(1);
      if (existing) {
        await tx.update(assessmentScores).set({ score: s.score, gradedAt: new Date(), gradedByUserId: auth.id, updatedAt: new Date() }).where(eq(assessmentScores.id, existing.id));
      } else {
        await tx.insert(assessmentScores).values({ assessmentId: assessment.id, enrollmentId: s.enrollmentId, score: s.score, gradedAt: new Date(), gradedByUserId: auth.id });
      }

      if (assessment.type === "assignment") {
        const [sub] = await tx.select().from(assignmentSubmissions).where(and(eq(assignmentSubmissions.assessmentId, assessment.id), eq(assignmentSubmissions.enrollmentId, s.enrollmentId))).limit(1);
        if (sub) await tx.update(assignmentSubmissions).set({ status: "graded", gradedAt: new Date(), gradedByUserId: auth.id, updatedAt: new Date() }).where(eq(assignmentSubmissions.id, sub.id));
      }
    }
  });

  const averages = await calculateInstanceAverages(instance.id);
  await logActivity({ actorUserId: auth.id, instanceId: instance.id, action: "assessment_scores.updated", entityType: "assessment", entityId: assessment.id, summary: `Updated scores for ${assessment.title}` });
  res.json({ ok: true, averages });
}));

assessmentsRouter.post("/assignments/:id/submit", asyncHandler(async (req, res) => {
  const auth = req.auth!;
  if (auth.role !== "student") throw forbidden("Only students can submit assignments");
  const [assessment] = await db.select().from(assessments).where(eq(assessments.id, param(req.params.id))).limit(1);
  if (!assessment || assessment.type !== "assignment") throw notFound("Assignment not found");
  const { enrollment, instance } = await assertStudentEnrolledAndOpen(assessment.instanceId, auth.id);
  const [assignment] = await db.select().from(assignmentDetails).where(eq(assignmentDetails.assessmentId, assessment.id)).limit(1);
  if (!assignment) throw notFound("Assignment details not found");
  const input = z.object({ fileId: z.string().uuid() }).parse(req.body);
  const [file] = await db.select().from(storedFiles).where(eq(storedFiles.id, input.fileId)).limit(1);
  if (!file) throw badRequest("File not found");

  const now = new Date();
  const status = now > assignment.dueAt ? "late" as const : "submitted" as const;
  const [existing] = await db.select().from(assignmentSubmissions).where(and(eq(assignmentSubmissions.assessmentId, assessment.id), eq(assignmentSubmissions.enrollmentId, enrollment.id))).limit(1);
  let submission;
  if (existing) {
    [submission] = await db.update(assignmentSubmissions).set({ fileId: file.id, submittedAt: now, status, updatedAt: now }).where(eq(assignmentSubmissions.id, existing.id)).returning();
  } else {
    [submission] = await db.insert(assignmentSubmissions).values({ assessmentId: assessment.id, enrollmentId: enrollment.id, fileId: file.id, submittedAt: now, status }).returning();
  }
  await logActivity({ actorUserId: auth.id, instanceId: instance.id, action: "assignment.submitted", entityType: "assignment_submission", entityId: submission.id, summary: `Submitted assignment ${assessment.title}` });
  res.status(existing ? 200 : 201).json({ submission });
}));

assessmentsRouter.patch("/assignments/:id/due-date", asyncHandler(async (req, res) => {
  const auth = req.auth!;
  const [assessment] = await db.select().from(assessments).where(eq(assessments.id, param(req.params.id))).limit(1);
  if (!assessment || assessment.type !== "assignment") throw notFound("Assignment not found");
  const instance = await getInstanceOrThrow(assessment.instanceId);
  if (auth.role === "teacher") await assertTeacherAssigned(instance.id, auth.id);
  else if (auth.role !== "admin") throw forbidden();

  const [assignment] = await db.select().from(assignmentDetails).where(eq(assignmentDetails.assessmentId, assessment.id)).limit(1);
  if (!assignment) throw notFound("Assignment details not found");

  const input = z.object({ dueAt: z.string().datetime() }).parse(req.body);
  const nextDueAt = new Date(input.dueAt);
  const now = new Date();
  if (assignment.dueAt.getTime() > now.getTime()) throw badRequest("Only past-due assignments can be extended");
  if (nextDueAt.getTime() <= assignment.dueAt.getTime()) throw badRequest("New deadline must be after the current deadline");
  if (nextDueAt.getTime() <= now.getTime()) throw badRequest("New deadline must be in the future");

  const [updated] = await db.update(assignmentDetails)
    .set({ dueAt: nextDueAt })
    .where(eq(assignmentDetails.assessmentId, assessment.id))
    .returning();
  await logActivity({
    actorUserId: auth.id,
    instanceId: instance.id,
    action: "assignment.deadline_extended",
    entityType: "assignment",
    entityId: assessment.id,
    summary: `Extended deadline for "${assessment.title}" from ${assignment.dueAt.toISOString()} to ${nextDueAt.toISOString()}`
  });
  res.json({ assignment: updated });
}));

assessmentsRouter.get("/instances/:id/assignments", asyncHandler(async (req, res) => {
  await assertCanViewInstance(param(req.params.id), req.auth!);
  const rows = await db.select({ assessment: assessments, assignment: assignmentDetails })
    .from(assessments).innerJoin(assignmentDetails, eq(assignmentDetails.assessmentId, assessments.id))
    .where(eq(assessments.instanceId, param(req.params.id))).orderBy(desc(assignmentDetails.dueAt));
  res.json({ items: rows });
}));

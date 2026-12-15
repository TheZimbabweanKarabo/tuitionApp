import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "../../db/index.js";
import { assessmentScores, assessmentWeightSets, assessmentWeights, assessments, enrollments } from "../../db/schema/index.js";
import { badRequest } from "../../lib/errors.js";

export type WeightInput = { assessmentId: string; weight: number }; // percent, e.g. 40

export function normalizeWeights(inputs: WeightInput[]) {
  if (inputs.length === 0) throw badRequest("At least one assessment weight is required");
  const seen = new Set<string>();
  let total = 0;
  const rows = inputs.map((i) => {
    if (seen.has(i.assessmentId)) throw badRequest("Duplicate assessment in weights");
    seen.add(i.assessmentId);
    if (!Number.isFinite(i.weight) || i.weight < 0 || i.weight > 100) throw badRequest("Weight must be between 0 and 100");
    const bp = Math.round(i.weight * 100);
    total += bp;
    return { assessmentId: i.assessmentId, weightBasisPoints: bp };
  });
  if (total !== 10000) throw badRequest(`Weights must total 100%. Current total: ${(total / 100).toFixed(2)}%`);
  return rows;
}

export async function getPublishedWeightMap(instanceId: string) {
  const [set] = await db.select().from(assessmentWeightSets)
    .where(and(eq(assessmentWeightSets.instanceId, instanceId), eq(assessmentWeightSets.status, "published")))
    .orderBy(sql`${assessmentWeightSets.submittedAt} desc nulls last`, sql`${assessmentWeightSets.createdAt} desc`)
    .limit(1);
  if (!set) return { set: null as null, weights: new Map<string, number>() };
  const rows = await db.select().from(assessmentWeights).where(eq(assessmentWeights.weightSetId, set.id));
  return { set, weights: new Map(rows.map((r) => [r.assessmentId, r.weightBasisPoints])) };
}

export async function calculateInstanceAverages(instanceId: string) {
  const { set, weights } = await getPublishedWeightMap(instanceId);
  const enrollmentRows = await db.select().from(enrollments).where(and(eq(enrollments.instanceId, instanceId), eq(enrollments.status, "active")));
  const assessmentRows = await db.select().from(assessments).where(eq(assessments.instanceId, instanceId));
  const assessmentIds = assessmentRows.map((a) => a.id);
  const maxById = new Map(assessmentRows.map((a) => [a.id, a.maxScore]));
  const scores = assessmentIds.length
    ? await db.select().from(assessmentScores).where(inArray(assessmentScores.assessmentId, assessmentIds))
    : [];

  const scoresByEnrollment = new Map<string, Map<string, number | null>>();
  for (const s of scores) {
    if (!scoresByEnrollment.has(s.enrollmentId)) scoresByEnrollment.set(s.enrollmentId, new Map());
    scoresByEnrollment.get(s.enrollmentId)!.set(s.assessmentId, s.score);
  }

  const perStudent = enrollmentRows.map((enrollment) => {
    const studentScores = scoresByEnrollment.get(enrollment.id) ?? new Map<string, number | null>();
    let weightedNumerator = 0;
    let gradedWeight = 0;
    for (const [assessmentId, weightBp] of weights.entries()) {
      const score = studentScores.get(assessmentId);
      if (score === null || score === undefined) continue; // exclude ungraded
      const max = maxById.get(assessmentId) ?? 100;
      if (max <= 0) continue;
      weightedNumerator += (score / max) * weightBp;
      gradedWeight += weightBp;
    }
    const averagePercent = gradedWeight > 0 ? (weightedNumerator / gradedWeight) * 100 : null;
    return {
      enrollmentId: enrollment.id,
      studentId: enrollment.studentId,
      gradedWeightBasisPoints: gradedWeight,
      totalConfiguredWeightBasisPoints: Array.from(weights.values()).reduce((a, b) => a + b, 0),
      averagePercent: averagePercent === null ? null : Math.round(averagePercent * 100) / 100
    };
  });

  const gradedAverages = perStudent.map((p) => p.averagePercent).filter((v): v is number => v !== null);
  const classAveragePercent = gradedAverages.length ? Math.round((gradedAverages.reduce((a, b) => a + b, 0) / gradedAverages.length) * 100) / 100 : null;

  return {
    weightSetId: set?.id ?? null,
    weights: Array.from(weights.entries()).map(([assessmentId, weightBasisPoints]) => ({ assessmentId, weightBasisPoints, weightPercent: weightBasisPoints / 100 })),
    perStudent,
    classAveragePercent
  };
}

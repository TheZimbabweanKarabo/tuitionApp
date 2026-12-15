import { and, eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { enrollments, instanceTeachers, subjectInstances } from "../db/schema/index.js";
import { forbidden, notFound } from "./errors.js";

export async function getInstanceOrThrow(instanceId: string) {
  const [instance] = await db.select().from(subjectInstances).where(eq(subjectInstances.id, instanceId)).limit(1);
  if (!instance) throw notFound("Subject instance not found");
  return instance;
}

export async function assertTeacherAssigned(instanceId: string, userId: string) {
  const [row] = await db
    .select({ instanceId: instanceTeachers.instanceId })
    .from(instanceTeachers)
    .where(and(eq(instanceTeachers.instanceId, instanceId), eq(instanceTeachers.teacherId, userId)))
    .limit(1);
  if (!row) throw forbidden("Teacher is not assigned to this subject instance");
}

export async function assertStudentEnrolledAndOpen(instanceId: string, studentId: string) {
  const instance = await getInstanceOrThrow(instanceId);
  if (instance.status !== "open") throw forbidden("Subject is locked for students");
  const [enrollment] = await db
    .select()
    .from(enrollments)
    .where(and(eq(enrollments.instanceId, instanceId), eq(enrollments.studentId, studentId), eq(enrollments.status, "active")))
    .limit(1);
  if (!enrollment) throw forbidden("Student is not enrolled in this subject instance");
  return { instance, enrollment };
}

export async function assertCanViewInstance(instanceId: string, auth: { id: string; role: "admin" | "teacher" | "student" }) {
  const instance = await getInstanceOrThrow(instanceId);
  if (auth.role === "admin") return { instance };
  if (auth.role === "teacher") {
    await assertTeacherAssigned(instanceId, auth.id);
    return { instance };
  }
  const { enrollment } = await assertStudentEnrolledAndOpen(instanceId, auth.id);
  return { instance, enrollment };
}

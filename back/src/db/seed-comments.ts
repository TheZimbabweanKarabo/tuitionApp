import { and, eq, isNull } from "drizzle-orm";
import { db, pool } from "./client.js";
import { enrollments, instanceTeachers, subjectInstances, users } from "./schema/index.js";

type SeedComment = {
  studentEmail: string;
  subjectDisplayName: string;
  comment: string;
};

const SEED_COMMENTS: SeedComment[] = [
  {
    studentEmail: "alex.rivera@klas.edu",
    subjectDisplayName: "Mathematics — Batch A",
    comment: "Strong progress on integration. Keep showing full working on multi-step problems."
  },
  {
    studentEmail: "maya.patel@klas.edu",
    subjectDisplayName: "Mathematics — Batch A",
    comment: "Excellent consistency. Try the challenge problems to deepen proof writing."
  },
  {
    studentEmail: "sofia.chen@klas.edu",
    subjectDisplayName: "Mathematics — Batch A",
    comment: "Great quiz performance. Focus on pacing during longer exam questions."
  },
  {
    studentEmail: "alex.rivera@klas.edu",
    subjectDisplayName: "Physics — Batch B",
    comment: "Good lab reasoning. Add clearer units and uncertainty notes in reports."
  },
  {
    studentEmail: "maya.patel@klas.edu",
    subjectDisplayName: "Calculus — Batch B",
    comment: "Very solid derivative work. Review limit notation for full-credit explanations."
  }
];

async function main() {
  let updated = 0;
  let skipped = 0;

  for (const item of SEED_COMMENTS) {
    const [student] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, item.studentEmail))
      .limit(1);
    const [instance] = await db
      .select({ id: subjectInstances.id })
      .from(subjectInstances)
      .where(eq(subjectInstances.displayName, item.subjectDisplayName))
      .limit(1);

    if (!student || !instance) {
      console.log(`skip: missing student/subject for ${item.studentEmail} / ${item.subjectDisplayName}`);
      skipped += 1;
      continue;
    }

    const [enrollment] = await db
      .select({ id: enrollments.id, teacherComment: enrollments.teacherComment })
      .from(enrollments)
      .where(and(eq(enrollments.instanceId, instance.id), eq(enrollments.studentId, student.id)))
      .limit(1);

    if (!enrollment) {
      console.log(`skip: no enrollment for ${item.studentEmail} / ${item.subjectDisplayName}`);
      skipped += 1;
      continue;
    }
    if (enrollment.teacherComment) {
      console.log(`skip: comment already exists for ${item.studentEmail} / ${item.subjectDisplayName}`);
      skipped += 1;
      continue;
    }

    const [teacher] = await db
      .select({ teacherId: instanceTeachers.teacherId })
      .from(instanceTeachers)
      .where(eq(instanceTeachers.instanceId, instance.id))
      .limit(1);

    await db
      .update(enrollments)
      .set({
        teacherComment: item.comment,
        teacherCommentAuthorUserId: teacher?.teacherId ?? null,
        teacherCommentUpdatedAt: new Date(),
        updatedAt: new Date()
      })
      .where(and(eq(enrollments.id, enrollment.id), isNull(enrollments.teacherComment)));

    console.log(`seeded: ${item.studentEmail} / ${item.subjectDisplayName}`);
    updated += 1;
  }

  console.log(`Done. Updated ${updated} comment(s), skipped ${skipped}.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });

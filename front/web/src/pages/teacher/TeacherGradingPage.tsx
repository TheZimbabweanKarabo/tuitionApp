import { useNavigate } from "react-router-dom";
import { CircleHelp, ClipboardCheck, FileText } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import {
  getSubject,
  teacherAssessments,
  type TeacherAssessment,
} from "@tuition/shared";
import {
  Badge,
  Button,
  Card,
  PageHeader,
  SectionHeading,
  SubjectIconTile,
} from "../../components/ui";
import styles from "./TeacherGradingPage.module.css";

const kindIcons: Record<TeacherAssessment["kind"], LucideIcon> = {
  exam: ClipboardCheck,
  quiz: CircleHelp,
  assignment: FileText,
};

export default function TeacherGradingPage() {
  const navigate = useNavigate();

  return (
    <div className={styles.page}>
      <PageHeader
        title="Grading"
        subtitle="Review assessments and enter scores across your active subjects."
      />

      <SectionHeading
        title="Assessments"
        meta={`${teacherAssessments.length} assessments in Mathematics — Batch A`}
      />

      <div className={styles.list}>
        {teacherAssessments.map((assessment) => {
          const subject = getSubject(assessment.subjectId);
          const Icon = kindIcons[assessment.kind];
          return (
            <Card key={assessment.id} className={styles.card}>
              <SubjectIconTile
                icon={subject.icon}
                color={subject.color}
                size={44}
              />
              <span className={styles.kindIcon}>
                <Icon size={18} strokeWidth={2} />
              </span>
              <div className={styles.copy}>
                <h2 className={styles.title}>{assessment.title}</h2>
                <p className={styles.meta}>
                  {subject.displayName} • {assessment.maxScore} pts •{" "}
                  {assessment.gradedCount}/{assessment.totalCount} graded
                </p>
              </div>
              <Badge
                label={`Class avg ${assessment.classAverage.toFixed(1)}%`}
                tone="neutral"
              />
              <Button
                label="Grade"
                size="sm"
                onClick={() =>
                  navigate(
                    `/teacher/grade-entry/${subject.id}/${assessment.id}`,
                  )
                }
              />
            </Card>
          );
        })}
      </div>
    </div>
  );
}

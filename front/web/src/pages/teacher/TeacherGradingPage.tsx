import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CircleHelp, ClipboardCheck, FileText } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { TeacherAssessment } from "@tuition/shared";
import { useWorkspaceSnapshot } from "../../context/WorkspaceContext";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  PageHeader,
  SectionHeading,
  SubjectIconTile,
  SubjectSelect,
} from "../../components/ui";
import styles from "./TeacherGradingPage.module.css";

const kindIcons: Record<TeacherAssessment["kind"], LucideIcon> = {
  exam: ClipboardCheck,
  quiz: CircleHelp,
  assignment: FileText,
};

export default function TeacherGradingPage() {
  const navigate = useNavigate();
  const snapshot = useWorkspaceSnapshot();
  const subjects = snapshot.subjects;
  const [selectedSubjectId, setSelectedSubjectId] = useState(
    () => subjects[0]?.id ?? "",
  );
  const selectedSubject =
    subjects.find((subject) => subject.id === selectedSubjectId) ??
    subjects[0];

  if (!selectedSubject) {
    return (
      <div className={styles.page}>
        <PageHeader
          title="Grading"
          subtitle="Review assessments and enter scores across your active subjects."
        />
        <EmptyState
          icon={ClipboardCheck}
          title="No subjects assigned"
          message="You have not been assigned to any subject instances yet."
        />
      </div>
    );
  }

  const subjectOptions = subjects.map((subject) => ({
    id: subject.id,
    label: subject.displayName,
    icon: subject.icon,
    color: subject.color,
  }));
  const assessments = snapshot.teacherAssessments.filter(
    (assessment) => assessment.subjectId === selectedSubject.id,
  );

  return (
    <div className={styles.page}>
      <PageHeader
        title="Grading"
        subtitle="Review assessments and enter scores across your active subjects."
        tools={
          <SubjectSelect
            options={subjectOptions}
            value={selectedSubject.id}
            onChange={setSelectedSubjectId}
          />
        }
      />

      <SectionHeading
        title="Assessments"
        meta={`${assessments.length} ${
          assessments.length === 1 ? "assessment" : "assessments"
        } in ${selectedSubject.displayName}`}
      />

      {assessments.length ? (
        <div className={styles.list}>
          {assessments.map((assessment) => {
            const Icon = kindIcons[assessment.kind];
            return (
              <Card key={assessment.id} className={styles.card}>
                <SubjectIconTile
                  icon={selectedSubject.icon}
                  color={selectedSubject.color}
                  size={44}
                />
                <span className={styles.kindIcon}>
                  <Icon size={18} strokeWidth={2} />
                </span>
                <div className={styles.copy}>
                  <h2 className={styles.title}>{assessment.title}</h2>
                  <p className={styles.meta}>
                    {selectedSubject.displayName} • {assessment.maxScore} pts
                    • {assessment.gradedCount}/{assessment.totalCount} graded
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
                      `/teacher/grade-entry/${selectedSubject.id}/${assessment.id}`,
                    )
                  }
                />
              </Card>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={ClipboardCheck}
          title="No assessments for this subject"
          message={`${selectedSubject.displayName} doesn't have any assessments to grade yet.`}
        />
      )}
    </div>
  );
}

import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  CircleHelp,
  ClipboardList,
  FileText,
  PenLine,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import {
  getSubject,
  teacherAssessments,
  type TeacherAssessment,
} from "@tuition/shared";
import {
  Button,
  Card,
  EmptyState,
  Field,
  Notice,
  PageHeader,
  SectionHeading,
} from "../../components/ui";
import styles from "./TeacherGradeSelectPage.module.css";

const kindIcons: Record<TeacherAssessment["kind"], LucideIcon> = {
  exam: ClipboardList,
  quiz: CircleHelp,
  assignment: FileText,
};

export default function TeacherGradeSelectPage() {
  const navigate = useNavigate();
  const params = useParams<{ subjectId: string }>();
  const subject = getSubject(params.subjectId ?? "math-a");
  const [name, setName] = useState("");
  const [maxPoints, setMaxPoints] = useState("100");
  const [notice, setNotice] = useState<string | null>(null);

  const assessments = teacherAssessments.filter(
    (item) => item.subjectId === subject.id,
  );

  const createAndGrade = () => {
    if (!name.trim()) {
      setNotice("Enter an assessment name to continue.");
      return;
    }
    setNotice(null);
    navigate(
      `/teacher/grade-entry/${subject.id}/custom?name=${encodeURIComponent(name.trim())}&max=${encodeURIComponent(maxPoints || "100")}`,
    );
  };

  return (
    <div className={styles.page}>
      <PageHeader
        backTo={`/teacher/subject/${subject.id}/grades`}
        title="Edit Grades"
        subtitle={`${subject.displayName} • Choose or create an assessment`}
      />

      {notice ? <Notice tone="neutral">{notice}</Notice> : null}

      <div className={styles.columns}>
        <Card className={styles.newCard}>
          <div className={styles.newHeader}>
            <span className={styles.newIcon}>
              <PenLine size={19} strokeWidth={2} />
            </span>
            <h2 className={styles.newTitle}>New Assessment</h2>
          </div>
          <Field
            label="Assessment Name"
            value={name}
            onChange={setName}
            placeholder="e.g., Quiz 4: Integrals"
          />
          <Field
            label="Max Points"
            value={maxPoints}
            onChange={setMaxPoints}
            placeholder="100"
          />
          <Button label="Create & Grade" size="lg" fullWidth onClick={createAndGrade} />
        </Card>

        <div className={styles.existingColumn}>
          <SectionHeading
            title="Existing Assessments"
            meta={`${assessments.length} assessments`}
          />
          <div className={styles.list}>
            {assessments.length ? (
              assessments.map((assessment) => {
                const Icon = kindIcons[assessment.kind];
                return (
                  <Card key={assessment.id} className={styles.assessmentCard}>
                    <span className={styles.assessmentIcon}>
                      <Icon size={20} strokeWidth={2} />
                    </span>
                    <div className={styles.copy}>
                      <h3 className={styles.title}>{assessment.title}</h3>
                      <p className={styles.meta}>
                        {assessment.maxScore} pts • {assessment.gradedCount}/
                        {assessment.totalCount} graded
                      </p>
                    </div>
                    <Button
                      label="Select"
                      size="sm"
                      onClick={() =>
                        navigate(
                          `/teacher/grade-entry/${subject.id}/${assessment.id}`,
                        )
                      }
                    />
                  </Card>
                );
              })
            ) : (
              <EmptyState
                icon={ClipboardList}
                title="No assessments yet"
                message="Use the form to create the first assessment for this subject."
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

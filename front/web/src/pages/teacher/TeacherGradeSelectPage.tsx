import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  CircleHelp,
  ClipboardList,
  FileText,
  PenLine,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { TeacherAssessment } from "@tuition/shared";
import { useAuth } from "../../context/AuthContext";
import {
  useWorkspace,
  useWorkspaceSnapshot,
} from "../../context/WorkspaceContext";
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
  const snapshot = useWorkspaceSnapshot();
  const { activeAccount, request } = useAuth();
  const { reload } = useWorkspace();
  const subject = snapshot.subjects.find(
    (item) => item.id === params.subjectId,
  );
  const [name, setName] = useState("");
  const [maxPoints, setMaxPoints] = useState("100");
  const [notice, setNotice] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const assessments = snapshot.teacherAssessments.filter(
    (item) => item.subjectId === subject?.id,
  );

  if (!subject) {
    return (
      <div className={styles.page}>
        <PageHeader
          backTo="/teacher/subjects"
          title="Subject unavailable"
          subtitle="This subject instance was not found for your account."
        />
        <EmptyState
          icon={ClipboardList}
          title="Subject not found"
          message="Choose a subject from your teaching schedule."
        />
      </div>
    );
  }

  const createAndGrade = async () => {
    if (!activeAccount) return;
    if (!name.trim()) {
      setNotice("Enter an assessment name to continue.");
      return;
    }
    setCreating(true);
    setNotice(null);
    try {
      const maxScore = Math.max(1, Math.round(Number(maxPoints) || 100));
      const created = await request<{ assessment: { id: string } }>(
        activeAccount.user.id,
        `/instances/${subject.id}/assessments`,
        {
          method: "POST",
          body: { type: "quiz", title: name.trim(), maxScore },
        },
      );
      await reload();
      setName("");
      setMaxPoints("100");
      navigate(`/teacher/grade-entry/${subject.id}/${created.assessment.id}`);
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "Could not create the assessment.",
      );
    } finally {
      setCreating(false);
    }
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
          <Button
            label={creating ? "Creating…" : "Create & Grade"}
            size="lg"
            fullWidth
            disabled={creating}
            onClick={() => void createAndGrade()}
          />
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

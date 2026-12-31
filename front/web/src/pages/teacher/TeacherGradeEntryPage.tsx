import { useState } from "react";
import { useParams } from "react-router-dom";
import { Minus, Plus, Search, Undo2 } from "lucide-react";
import type {
  StudentRosterPerson,
  SubjectInstance,
  TeacherAssessment,
} from "@tuition/shared";
import { useAuth } from "../../context/AuthContext";
import {
  useWorkspace,
  useWorkspaceSnapshot,
} from "../../context/WorkspaceContext";
import {
  Avatar,
  Button,
  Card,
  EmptyState,
  Notice,
  PageHeader,
  RoundIconButton,
  SearchField,
} from "../../components/ui";
import styles from "./TeacherGradeEntryPage.module.css";

export default function TeacherGradeEntryPage() {
  const params = useParams<{ subjectId: string; assessmentId: string }>();
  const snapshot = useWorkspaceSnapshot();
  const subject = snapshot.subjects.find(
    (item) => item.id === params.subjectId,
  );
  const assessment = snapshot.teacherAssessments.find(
    (item) => item.id === params.assessmentId,
  );
  const roster = subject
    ? ((snapshot.studentRosterBySubject ?? {})[subject.id] ?? [])
    : [];

  if (!subject || !assessment) {
    return (
      <div className={styles.page}>
        <PageHeader
          backTo="/teacher/subjects"
          title="Assessment unavailable"
          subtitle="This assessment could not be found for your account."
        />
        <EmptyState
          icon={Search}
          title="Assessment not found"
          message="Choose a subject and assessment from the grading queue."
        />
      </div>
    );
  }

  return (
    <TeacherGradeEntryContent
      key={assessment.id}
      subject={subject}
      assessment={assessment}
      roster={roster}
    />
  );
}

function TeacherGradeEntryContent({
  subject,
  assessment,
  roster,
}: {
  subject: SubjectInstance;
  assessment: TeacherAssessment;
  roster: StudentRosterPerson[];
}) {
  const snapshot = useWorkspaceSnapshot();
  const { activeAccount, request } = useAuth();
  const { reload } = useWorkspace();
  const enrollments = (snapshot.enrollmentsBySubject ?? {})[subject.id] ?? [];

  const initialScores: Record<string, number | null> = Object.fromEntries(
    roster.map((student) => [student.id, assessment.scores[student.id] ?? null]),
  );
  const [scores, setScores] = useState<Record<string, number | null>>(initialScores);
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const filteredRoster = roster.filter((student) =>
    `${student.name} ${student.directoryId}`
      .toLowerCase()
      .includes(query.toLowerCase()),
  );

  const updateScore = (studentId: string, next: number) => {
    const clamped = Math.max(0, Math.min(assessment.maxScore, next));
    setScores((prev) => ({ ...prev, [studentId]: clamped }));
    setNotice(null);
  };

  const saveGrades = async () => {
    if (!activeAccount) return;
    setSaving(true);
    setNotice(null);
    try {
      const payload = roster
        .map((student) => {
          const enrollment = enrollments.find(
            (item) => item.studentId === student.id,
          );
          if (!enrollment) return null;
          return {
            enrollmentId: enrollment.id,
            score: scores[student.id] ?? null,
          };
        })
        .filter(
          (
            row,
          ): row is { enrollmentId: string; score: number | null } =>
            row !== null,
        );
      await request(
        activeAccount.user.id,
        `/assessments/${assessment.id}/scores`,
        { method: "PUT", body: { scores: payload } },
      );
      await reload();
      setNotice(`Grades saved for ${assessment.title}.`);
    } catch (error) {
      setNotice(
        error instanceof Error ? error.message : "Could not save grades.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={styles.page}>
      <PageHeader
        backTo={`/teacher/grade-select/${subject.id}`}
        title={assessment.title}
        subtitle={`${subject.displayName} • ${assessment.maxScore} pts max`}
      />

      <div className={styles.toolbar}>
        <Button
          label="Undo"
          icon={Undo2}
          variant="secondary"
          size="sm"
          onClick={() => {
            setScores(initialScores);
            setNotice("Score changes undone.");
          }}
        />
        <SearchField
          value={query}
          onChange={setQuery}
          placeholder="Search students by name or ID..."
          className={styles.search}
        />
      </div>

      {notice ? <Notice>{notice}</Notice> : null}

      <div className={styles.list}>
        {filteredRoster.length ? (
          filteredRoster.map((student) => {
            const score = scores[student.id] ?? null;
            return (
              <Card key={student.id} className={styles.card}>
                <Avatar initials={student.initials} />
                <div className={styles.copy}>
                  <h2 className={styles.name}>{student.name}</h2>
                  <p className={styles.meta}>ID #{student.directoryId}</p>
                </div>
                <div className={styles.stepper}>
                  <RoundIconButton
                    icon={Minus}
                    label={`Decrease ${student.name} score`}
                    size={34}
                    variant="surface"
                    onClick={() => updateScore(student.id, (score ?? 0) - 1)}
                  />
                  <input
                    className={styles.scoreInput}
                    value={score === null ? "" : String(score)}
                    placeholder="–"
                    inputMode="numeric"
                    aria-label={`${student.name} score`}
                    onChange={(event) => {
                      const digits = event.target.value.replace(/[^0-9]/g, "");
                      if (!digits) {
                        setScores((prev) => ({ ...prev, [student.id]: null }));
                        return;
                      }
                      updateScore(student.id, Number(digits));
                    }}
                  />
                  <RoundIconButton
                    icon={Plus}
                    label={`Increase ${student.name} score`}
                    size={34}
                    variant="surface"
                    onClick={() => updateScore(student.id, (score ?? 0) + 1)}
                  />
                </div>
              </Card>
            );
          })
        ) : (
          <EmptyState
            icon={Search}
            title="No students found"
            message="Try another name or directory ID."
          />
        )}
      </div>

      <div className={styles.footer}>
        <Button
          label={saving ? "Saving…" : "Save Grades"}
          size="lg"
          fullWidth
          disabled={saving || roster.length === 0}
          onClick={() => void saveGrades()}
        />
      </div>
    </div>
  );
}

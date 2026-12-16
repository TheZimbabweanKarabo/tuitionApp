import { useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { Minus, Plus, Search, Undo2 } from "lucide-react";
import {
  getSubject,
  mathClassRoster,
  teacherAssessments,
} from "@tuition/shared";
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
  const [searchParams] = useSearchParams();
  const subject = getSubject(params.subjectId ?? "math-a");
  const assessmentId = params.assessmentId ?? "midterm-examination";
  const assessment = teacherAssessments.find(
    (item) => item.id === assessmentId,
  );
  const customName = searchParams.get("name") ?? "";
  const customMax = Number(searchParams.get("max")) || 100;
  const title = assessment?.title ?? (customName || "New Assessment");
  const maxScore = assessment?.maxScore ?? customMax;

  const initialScores: Record<string, number | null> = assessment
    ? { ...assessment.scores }
    : Object.fromEntries(mathClassRoster.map((student) => [student.id, null]));

  const [scores, setScores] = useState<Record<string, number | null>>(initialScores);
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const roster = mathClassRoster.filter((student) =>
    `${student.name} ${student.directoryId}`
      .toLowerCase()
      .includes(query.toLowerCase()),
  );

  const updateScore = (studentId: string, next: number) => {
    const clamped = Math.max(0, Math.min(maxScore, next));
    setScores((prev) => ({ ...prev, [studentId]: clamped }));
    setNotice(null);
  };

  return (
    <div className={styles.page}>
      <PageHeader
        backTo={`/teacher/grade-select/${subject.id}`}
        title={title}
        subtitle={`${subject.displayName} • ${maxScore} pts max`}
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
        {roster.length ? (
          roster.map((student) => {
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
          label="Save Grades"
          size="lg"
          fullWidth
          onClick={() => setNotice(`Grades saved for ${title}.`)}
        />
      </div>
    </div>
  );
}

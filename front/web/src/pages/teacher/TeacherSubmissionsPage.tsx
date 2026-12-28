import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Search } from "lucide-react";
import { DueCountdown } from "../../components/DueCountdown";
import {
  useWorkspaceSnapshot,
} from "../../context/WorkspaceContext";
import {
  Avatar,
  Button,
  Card,
  EmptyState,
  PageHeader,
  SearchField,
} from "../../components/ui";
import styles from "./TeacherSubmissionsPage.module.css";

export default function TeacherSubmissionsPage() {
  const navigate = useNavigate();
  const params = useParams<{ subjectId: string; assignmentId: string }>();
  const snapshot = useWorkspaceSnapshot();
  const [query, setQuery] = useState("");

  const subject = snapshot.subjects.find(
    (item) => item.id === params.subjectId,
  );
  const assignmentId = params.assignmentId ?? "";
  const detail = snapshot.assignmentDetails[assignmentId];
  const roster = subject
    ? (snapshot.studentRosterBySubject[subject.id] ?? [])
    : [];
  const studentById = new Map(roster.map((student) => [student.id, student]));
  const rows = snapshot.submissionRoster[assignmentId] ?? [];

  const filtered = rows.filter((entry) => {
    const student = studentById.get(entry.studentId);
    return `${student?.name ?? ""} ${student?.directoryId ?? ""}`
      .toLowerCase()
      .includes(query.toLowerCase());
  });
  const submittedCount = rows.filter((entry) => entry.submitted).length;

  if (!subject || !detail) {
    return (
      <div className={styles.page}>
        <PageHeader
          backTo="/teacher/subjects"
          title="Assignment unavailable"
          subtitle="This assignment could not be found for your account."
        />
        <EmptyState
          icon={Search}
          title="Assignment not found"
          message="Choose a subject and assignment from your subjects."
        />
      </div>
    );
  }

  const openSubmission = (studentId: string) => {
    navigate(`/teacher/submission/${subject.id}/${assignmentId}/${studentId}`);
  };

  return (
    <div className={styles.page}>
      <PageHeader
        backTo={`/teacher/subject/${subject.id}/content`}
        title={detail.title}
        subtitle={`${subject.displayName} • ${submittedCount}/${rows.length} submitted`}
      />

      <DueCountdown dueAt={detail.dueAt} />

      <SearchField
        value={query}
        onChange={setQuery}
        placeholder="Search students..."
        className={styles.search}
      />

      {filtered.length ? (
        <div className={styles.list}>
          {filtered.map((entry) => {
            const student = studentById.get(entry.studentId);
            const name = student?.name ?? "Student";
            const initials = student?.initials ?? "S";
            return (
              <Card key={entry.studentId} className={styles.card}>
                <Avatar initials={initials} />
                <div className={styles.copy}>
                  <h2 className={styles.name}>{name}</h2>
                  <p className={styles.meta}>{entry.submittedLabel}</p>
                </div>
                {entry.submitted ? (
                  <Button
                    label="View"
                    size="sm"
                    variant="secondary"
                    onClick={() => openSubmission(entry.studentId)}
                  />
                ) : (
                  <button
                    type="button"
                    className={styles.pending}
                    onClick={() => openSubmission(entry.studentId)}
                  >
                    Pending
                  </button>
                )}
              </Card>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={Search}
          title="No students found"
          message="Try a different name or directory ID."
        />
      )}
    </div>
  );
}

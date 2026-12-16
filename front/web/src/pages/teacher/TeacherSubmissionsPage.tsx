import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Search } from "lucide-react";
import {
  getAssignment,
  getAssignmentDetail,
  getRosterStudent,
  getSubject,
  getSubmissions,
} from "@tuition/shared";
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
  const subject = getSubject(params.subjectId ?? "math-a");
  const assignmentId = params.assignmentId ?? "algebra-worksheet-1";
  const assignment = getAssignment(assignmentId);
  const detail = getAssignmentDetail(assignmentId);
  const [query, setQuery] = useState("");

  const rows = getSubmissions(assignmentId);
  const filtered = rows.filter((entry) => {
    const student = getRosterStudent(entry.studentId);
    return `${student.name} ${student.directoryId}`
      .toLowerCase()
      .includes(query.toLowerCase());
  });

  const openSubmission = (studentId: string) => {
    navigate(`/teacher/submission/${subject.id}/${assignmentId}/${studentId}`);
  };

  return (
    <div className={styles.page}>
      <PageHeader
        backTo={`/teacher/subject/${subject.id}/content`}
        title={assignment?.title ?? detail.title}
        subtitle={`${subject.displayName} • 18/24 submitted`}
      />

      <SearchField
        value={query}
        onChange={setQuery}
        placeholder="Search students..."
        className={styles.search}
      />

      {filtered.length ? (
        <div className={styles.list}>
          {filtered.map((entry) => {
            const student = getRosterStudent(entry.studentId);
            return (
              <Card key={entry.studentId} className={styles.card}>
                <Avatar initials={student.initials} />
                <div className={styles.copy}>
                  <h2 className={styles.name}>{student.name}</h2>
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

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Inbox, Lock } from "lucide-react";
import { useWorkspaceSnapshot } from "../../context/WorkspaceContext";
import {
  Button,
  Card,
  EmptyState,
  PageHeader,
  SearchField,
  SubjectIconTile,
} from "../../components/ui";
import styles from "./StudentSubjectsPage.module.css";

export default function StudentSubjectsPage() {
  const navigate = useNavigate();
  const snapshot = useWorkspaceSnapshot();
  const [query, setQuery] = useState("");

  const subjects = snapshot.subjects;
  const filtered = subjects.filter((subject) =>
    `${subject.displayName} ${subject.teacher} ${subject.term}`
      .toLowerCase()
      .includes(query.toLowerCase()),
  );

  return (
    <div className={styles.page}>
      <PageHeader
        title="All Subjects"
        subtitle={`${subjects.length} enrolled subject ${
          subjects.length === 1 ? "instance" : "instances"
        }`}
      />

      <SearchField
        value={query}
        onChange={setQuery}
        placeholder="Filter subjects..."
        className={styles.search}
      />

      {filtered.length ? (
        <div className={styles.subjectList}>
          {filtered.map((subject) => {
            const locked = subject.status === "locked";
            return (
              <Card key={subject.id} className={styles.subjectCard}>
                <SubjectIconTile
                  icon={subject.icon}
                  color={subject.color}
                  size={46}
                />
                <div className={styles.subjectCopy}>
                  <h2 className={styles.subjectName}>{subject.displayName}</h2>
                  <p className={styles.subjectMeta}>
                    {subject.teacher} • {subject.term}
                  </p>
                </div>
                {locked ? (
                  <span
                    className={styles.lockCircle}
                    role="img"
                    aria-label="Subject access locked"
                    title="Subject access is temporarily locked"
                  >
                    <Lock size={16} strokeWidth={2.2} />
                  </span>
                ) : (
                  <Button
                    label="Open"
                    size="sm"
                    onClick={() =>
                      navigate(`/student/subjects/${subject.id}/notes`)
                    }
                  />
                )}
              </Card>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={Inbox}
          title="No subjects found"
          message="Try another subject name or teacher."
        />
      )}
    </div>
  );
}

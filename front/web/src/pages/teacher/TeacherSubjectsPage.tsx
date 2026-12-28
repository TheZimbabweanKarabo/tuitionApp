import { useState } from "react";
import { useNavigate } from "react-router-dom";
import type { SubjectInstance } from "@tuition/shared";
import { useAuth } from "../../context/AuthContext";
import {
  useWorkspace,
  useWorkspaceSnapshot,
} from "../../context/WorkspaceContext";
import {
  Button,
  Card,
  Notice,
  PageHeader,
  SubjectIconTile,
  Toggle,
} from "../../components/ui";
import styles from "./TeacherSubjectsPage.module.css";

export default function TeacherSubjectsPage() {
  const navigate = useNavigate();
  const snapshot = useWorkspaceSnapshot();
  const { activeAccount, request } = useAuth();
  const { reload } = useWorkspace();
  const subjects = snapshot.subjects;
  const [access, setAccess] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(
      subjects.map((subject) => [subject.id, subject.status === "open"]),
    ),
  );
  const [notice, setNotice] = useState<string | null>(null);

  const toggleAccess = async (
    subject: SubjectInstance,
    open: boolean,
  ) => {
    if (!activeAccount) return;
    setAccess((prev) => ({ ...prev, [subject.id]: open }));
    setNotice(null);
    try {
      await request(activeAccount.user.id, `/subjects/instances/${subject.id}`, {
        method: "PATCH",
        body: { status: open ? "open" : "locked" },
      });
      setNotice(
        `Student access ${open ? "opened" : "closed"} for ${subject.displayName}.`,
      );
      await reload();
    } catch (error) {
      setAccess((prev) => ({ ...prev, [subject.id]: !open }));
      setNotice(
        error instanceof Error
          ? error.message
          : "Could not update student access.",
      );
    }
  };

  return (
    <div className={styles.page}>
      <PageHeader
        title="My Subjects"
        subtitle={`Manage student access and batches taught by ${
          snapshot.teacher?.name ?? snapshot.account.fullName
        }`}
      />

      {notice ? <Notice>{notice}</Notice> : null}

      <div className={styles.grid}>
        {subjects.map((subject) => {
          const open = access[subject.id] ?? subject.status === "open";
          return (
            <Card key={subject.id} className={styles.subjectCard}>
              <div className={styles.topRow}>
                <SubjectIconTile
                  icon={subject.icon}
                  color={subject.color}
                  size={48}
                />
                <div className={styles.copy}>
                  <h2 className={styles.name}>{subject.displayName}</h2>
                  <p className={styles.meta}>
                    {subject.term} • {subject.studentsCount} Students enrolled
                  </p>
                </div>
              </div>

              <div className={styles.accessRow}>
                <div className={styles.accessControl}>
                  <span
                    className={`${styles.accessLabel} ${open ? "" : styles.accessLabelClosed}`}
                  >
                    Student Access {open ? "Open" : "Closed"}
                  </span>
                  <Toggle
                    checked={open}
                    onChange={(value) => void toggleAccess(subject, value)}
                  />
                </div>
                <Button
                  label="Manage"
                  size="sm"
                  onClick={() =>
                    navigate(`/teacher/subject/${subject.id}/content`)
                  }
                />
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

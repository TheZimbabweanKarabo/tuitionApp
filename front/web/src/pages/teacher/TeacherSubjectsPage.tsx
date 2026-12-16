import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  currentTeacher,
  getSubject,
  teacherAssignedSubjectIds,
} from "@tuition/shared";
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
  const subjects = teacherAssignedSubjectIds.map(getSubject);
  const [access, setAccess] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(
      subjects.map((subject) => [subject.id, subject.status === "open"]),
    ),
  );
  const [notice, setNotice] = useState<string | null>(null);

  const toggleAccess = (subjectId: string, name: string, open: boolean) => {
    setAccess((prev) => ({ ...prev, [subjectId]: open }));
    setNotice(
      `Student access ${open ? "opened" : "closed"} for ${name}.`,
    );
  };

  return (
    <div className={styles.page}>
      <PageHeader
        title="My Subjects"
        subtitle={`Manage student access and batches taught by ${currentTeacher.name}`}
      />

      {notice ? <Notice>{notice}</Notice> : null}

      <div className={styles.grid}>
        {subjects.map((subject) => {
          const open = access[subject.id] ?? false;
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
                    onChange={(value) =>
                      toggleAccess(subject.id, subject.displayName, value)
                    }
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

import { useState } from "react";
import { useParams } from "react-router-dom";
import { CheckCircle2, Circle, Save, Search } from "lucide-react";
import {
  facultyDirectory,
  getSubject,
  studentDirectory,
} from "@tuition/shared";
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  Notice,
  PageHeader,
  SearchField,
} from "../../components/ui";
import styles from "./AdminAssignPage.module.css";

const initialEnrolledIds = ["alex-rivera", "maya-patel", "liam-oconnor"];

export default function AdminAssignPage() {
  const params = useParams<{ instanceId: string }>();
  const subject = getSubject(params.instanceId ?? "math-a");

  const [selectedTeacherId, setSelectedTeacherId] = useState(
    subject.teacherId,
  );
  const [enrolledIds, setEnrolledIds] =
    useState<string[]>(initialEnrolledIds);
  const [studentQuery, setStudentQuery] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const currentTeacher =
    facultyDirectory.find((person) => person.id === selectedTeacherId) ??
    facultyDirectory[0];

  const baseEnrollmentCount = Math.max(0, subject.studentsCount - 3);
  const enrollmentCount = baseEnrollmentCount + enrolledIds.length;

  const filteredStudents = studentDirectory.filter((student) =>
    `${student.name} ${student.directoryId} ${student.form} ${student.email}`
      .toLowerCase()
      .includes(studentQuery.toLowerCase()),
  );

  const selectTeacher = (teacherId: string) => {
    setSelectedTeacherId(teacherId);
    setNotice(null);
  };

  const toggleStudent = (studentId: string, enrolled: boolean) => {
    setEnrolledIds((prev) =>
      enrolled
        ? prev.filter((id) => id !== studentId)
        : [...prev, studentId],
    );
    setNotice(null);
  };

  const saveAssignments = () => {
    setNotice(
      `Assignments saved for ${subject.displayName}: ${currentTeacher.name} teaches ${enrollmentCount} enrolled students.`,
    );
  };

  return (
    <div className={styles.page}>
      <PageHeader
        backTo="/admin/instances"
        title={subject.displayName}
        titleAccessory={
          <Badge
            label={subject.adminStatusLabel}
            tone={
              subject.adminStatusLabel === "Open" ? "success" : "warning"
            }
            dot={subject.adminStatusLabel === "Open"}
          />
        }
        subtitle={`${subject.term} • Assign Lead Teacher & Enrolled Students`}
        actions={
          <Button label="Save Assignments" icon={Save} onClick={saveAssignments} />
        }
      />

      {notice ? <Notice>{notice}</Notice> : null}

      <div className={styles.columns}>
        <Card className={styles.panel}>
          <div className={styles.panelHeader}>
            <div className={styles.panelHeaderText}>
              <h2 className={styles.panelTitle}>Teacher Assignment</h2>
              <p className={styles.panelSub}>
                Current lead instructor and faculty list
              </p>
            </div>
          </div>

          <div className={styles.currentCard}>
            <Avatar
              initials={currentTeacher.initials}
              tone="dark"
              size={44}
            />
            <div className={styles.currentCopy}>
              <h3 className={styles.currentName}>{currentTeacher.name}</h3>
              <p className={styles.currentMeta}>
                {subject.name} • {currentTeacher.subjectCount} active{" "}
                {currentTeacher.subjectCount === 1 ? "batch" : "batches"}
              </p>
            </div>
            <Badge label="Assigned" tone="neutral" />
          </div>

          <p className={styles.eyebrow}>Select from faculty</p>
          <div className={styles.facultyList}>
            {facultyDirectory.map((person) => {
              const active = person.id === selectedTeacherId;
              return (
                <button
                  key={person.id}
                  type="button"
                  aria-pressed={active}
                  className={`${styles.facultyOption} ${active ? styles.facultyOptionActive : ""}`}
                  onClick={() => selectTeacher(person.id)}
                >
                  <Avatar
                    initials={person.initials}
                    tone={active ? "dark" : "light"}
                    size={36}
                  />
                  <span className={styles.facultyCopy}>
                    <span className={styles.facultyName}>{person.name}</span>
                    <span className={styles.facultyMeta}>
                      {person.department}
                    </span>
                  </span>
                  <span className={styles.radio}>
                    {active ? (
                      <CheckCircle2 size={20} strokeWidth={2.1} />
                    ) : (
                      <Circle size={20} strokeWidth={1.9} />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </Card>

        <Card className={styles.panel}>
          <div className={styles.panelHeader}>
            <div className={styles.panelHeaderText}>
              <h2 className={styles.panelTitle}>
                Student Enrollment ({enrollmentCount})
              </h2>
              <p className={styles.panelSub}>
                Add or remove students for {subject.displayName}
              </p>
            </div>
            <SearchField
              value={studentQuery}
              onChange={setStudentQuery}
              placeholder="Search directory..."
              className={styles.panelSearch}
            />
          </div>

          <div className={styles.studentList}>
            {filteredStudents.length ? (
              filteredStudents.map((student) => {
                const enrolled = enrolledIds.includes(student.id);
                return (
                  <Card
                    key={student.id}
                    tone="paper"
                    className={styles.studentRow}
                  >
                    <Avatar
                      initials={student.initials}
                      tone="light"
                      size={36}
                    />
                    <div className={styles.studentCopy}>
                      <h3 className={styles.studentName}>{student.name}</h3>
                      <p className={styles.studentMeta}>
                        ID #{student.directoryId} • {student.form}
                      </p>
                    </div>
                    <Badge
                      label={enrolled ? "Enrolled" : "Available"}
                      tone={enrolled ? "success" : "neutral"}
                    />
                    <Button
                      label={enrolled ? "Remove" : "Add"}
                      size="sm"
                      variant={enrolled ? "dangerSoft" : "primary"}
                      onClick={() => toggleStudent(student.id, enrolled)}
                    />
                  </Card>
                );
              })
            ) : (
              <EmptyState
                icon={Search}
                title="No students found"
                message="Try another name, directory ID, or form."
              />
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

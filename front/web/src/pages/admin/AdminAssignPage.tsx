import { useState } from "react";
import { useParams } from "react-router-dom";
import { CheckCircle2, Circle, Save, Search } from "lucide-react";
import type { SubjectInstance } from "@tuition/shared";
import { useAuth } from "../../context/AuthContext";
import {
  useWorkspace,
  useWorkspaceSnapshot,
} from "../../context/WorkspaceContext";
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

export default function AdminAssignPage() {
  const params = useParams<{ instanceId: string }>();
  const snapshot = useWorkspaceSnapshot();
  const subject = snapshot.subjects.find(
    (item) => item.id === params.instanceId,
  );

  if (!subject) {
    return (
      <div className={styles.page}>
        <PageHeader
          backTo="/admin/instances"
          title="Instance unavailable"
          subtitle="This subject instance could not be found."
        />
        <EmptyState
          icon={Search}
          title="Instance not found"
          message="Return to subject instances and choose another batch."
        />
      </div>
    );
  }

  return <AdminAssignContent key={subject.id} subject={subject} />;
}

function AdminAssignContent({ subject }: { subject: SubjectInstance }) {
  const snapshot = useWorkspaceSnapshot();
  const { activeAccount, request } = useAuth();
  const { reload } = useWorkspace();
  const facultyDirectory = snapshot.facultyDirectory;
  const studentDirectory = snapshot.studentDirectory;
  const initialEnrolledIds = ((snapshot.enrollmentsBySubject ?? {})[subject.id] ?? []).map(
    (enrollment) => enrollment.studentId,
  );
  const comments = (snapshot.subjectCommentsBySubject ?? {})[subject.id] ?? [];

  const [selectedTeacherId, setSelectedTeacherId] = useState(
    subject.teacherId || facultyDirectory[0]?.id || "",
  );
  const [enrolledIds, setEnrolledIds] = useState<Set<string>>(
    () => new Set(initialEnrolledIds),
  );
  const [studentQuery, setStudentQuery] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const currentTeacher =
    facultyDirectory.find((person) => person.id === selectedTeacherId) ??
    facultyDirectory[0];
  const enrollmentCount = enrolledIds.size;
  const enrollmentRows = (snapshot.enrollmentsBySubject ?? {})[subject.id] ?? [];
  const commentRows = comments.length
    ? comments
    : enrollmentRows.map((enrollment) => {
        const student = studentDirectory.find((person) => person.id === enrollment.studentId);
        return {
          enrollmentId: enrollment.id,
          studentId: enrollment.studentId,
          studentName: student?.name ?? "Student",
          directoryId: student?.directoryId ?? "—",
          comment: null,
          authorName: null,
          updatedAt: null
        };
      });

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
    setEnrolledIds((prev) => {
      const next = new Set(prev);
      if (enrolled) next.delete(studentId);
      else next.add(studentId);
      return next;
    });
    setNotice(null);
  };

  const saveAssignments = async () => {
    if (!activeAccount || saving) return;
    if (!selectedTeacherId) {
      setNotice("Select a teacher before saving assignments.");
      return;
    }
    setSaving(true);
    setNotice(null);
    try {
      const userId = activeAccount.user.id;
      await request(userId, `/subjects/instances/${subject.id}/teachers`, {
        method: "PUT",
        body: {
          teacherIds: [selectedTeacherId],
          leadTeacherId: selectedTeacherId,
        },
      });
      await request(userId, `/instances/${subject.id}/enrollments`, {
        method: "PUT",
        body: { studentIds: Array.from(enrolledIds) },
      });
      await reload();
      const teacherName = currentTeacher?.name ?? "Selected teacher";
      setNotice(
        `Assignments saved for ${subject.displayName}: ${teacherName} teaches ${enrollmentCount} enrolled students.`,
      );
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "Could not save assignments.",
      );
    } finally {
      setSaving(false);
    }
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
          <Button
            label={saving ? "Saving…" : "Save Assignments"}
            icon={Save}
            disabled={saving}
            onClick={() => void saveAssignments()}
          />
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

          {currentTeacher ? (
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
          ) : null}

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
                const enrolled = enrolledIds.has(student.id);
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

      <Card className={styles.panel}>
        <div className={styles.panelHeader}>
          <div className={styles.panelHeaderText}>
            <h2 className={styles.panelTitle}>Student Comments</h2>
            <p className={styles.panelSub}>
              Teacher comments for {subject.displayName}. Visible to the student, assigned teachers, and admins.
            </p>
          </div>
        </div>
        {enrollmentCount > 0 ? (
          <div className={styles.commentList}>
            {commentRows.map((comment) => (
              <div key={comment.enrollmentId} className={styles.commentRow}>
                <div className={styles.commentCopy}>
                  <p className={styles.commentName}>{comment.studentName}</p>
                  <p className={styles.commentMeta}>ID #{comment.directoryId}{comment.authorName ? ` • Last by ${comment.authorName}` : ""}</p>
                </div>
                <p className={comment.comment ? styles.commentText : styles.commentEmpty}>
                  {comment.comment ?? "No comment yet."}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState icon={Search} title="No enrolled students" message="Enroll students before adding subject comments." />
        )}
      </Card>
    </div>
  );
}

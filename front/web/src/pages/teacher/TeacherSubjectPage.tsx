import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Check,
  ClipboardCheck,
  ClipboardList,
  FileText,
  Megaphone,
  Pencil,
  Plus,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import {
  letterForScore,
  type SubjectInstance,
} from "@tuition/shared";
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
  SectionHeading,
  Toggle,
  UnderlineTabs,
} from "../../components/ui";
import { subjectTones } from "../../components/subjectVisuals";
import styles from "./TeacherSubjectPage.module.css";

const tabKeys = ["content", "grades", "attendance"] as const;
type TeacherTab = (typeof tabKeys)[number];

const tabItems: Array<{ key: TeacherTab; label: string }> = [
  { key: "content", label: "Content" },
  { key: "grades", label: "Grades" },
  { key: "attendance", label: "Attendance" },
];

function parseTab(value: string | undefined): TeacherTab {
  return tabKeys.find((key) => key === value) ?? "content";
}

const attendanceOrder = ["Present", "Late", "Absent"] as const;
type AttendanceStatus = (typeof attendanceOrder)[number];

const materialIcons: Record<string, LucideIcon> = {
  notes: FileText,
  assignment: ClipboardList,
  announcement: Megaphone,
};

const attendanceTone: Record<
  AttendanceStatus,
  "success" | "warning" | "danger"
> = {
  Present: "success",
  Late: "warning",
  Absent: "danger",
};

export default function TeacherSubjectPage() {
  const params = useParams<{ subjectId: string; tab?: string }>();
  const snapshot = useWorkspaceSnapshot();
  const subject = snapshot.subjects.find(
    (item) => item.id === params.subjectId,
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
          icon={FileText}
          title="Subject not found"
          message="Return to your subjects and choose another instance."
        />
      </div>
    );
  }

  return (
    <TeacherSubjectContent
      key={subject.id}
      subject={subject}
      tab={parseTab(params.tab)}
    />
  );
}

function TeacherSubjectContent({
  subject,
  tab,
}: {
  subject: SubjectInstance;
  tab: TeacherTab;
}) {
  const navigate = useNavigate();
  const snapshot = useWorkspaceSnapshot();
  const { activeAccount, request } = useAuth();
  const { reload } = useWorkspace();

  const assessments = snapshot.teacherAssessments.filter(
    (item) => item.subjectId === subject.id,
  );
  const roster = snapshot.studentRosterBySubject[subject.id] ?? [];
  const teacherAttendance = snapshot.teacherAttendanceBySubject[subject.id] ?? [];
  const materials = snapshot.teacherMaterialsBySubject[subject.id] ?? [];
  const enrollments = snapshot.enrollmentsBySubject[subject.id] ?? [];
  const sessionInfo = snapshot.attendanceSessionBySubject[subject.id];

  const [accessOpen, setAccessOpen] = useState(subject.status === "open");
  const [selectedAssessmentId, setSelectedAssessmentId] = useState(
    assessments[0]?.id ?? "",
  );
  const [attendance, setAttendance] = useState<
    Record<string, AttendanceStatus>
  >(() =>
    Object.fromEntries(
      teacherAttendance.map((entry) => [entry.studentId, entry.status]),
    ),
  );
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const selectedAssessment =
    assessments.find((item) => item.id === selectedAssessmentId) ??
    assessments[0];

  const statusFor = (studentId: string, fallback: AttendanceStatus) =>
    attendance[studentId] ?? fallback;

  const presentCount = teacherAttendance.filter(
    (entry) => statusFor(entry.studentId, entry.status) === "Present",
  ).length;
  const lateCount = teacherAttendance.filter(
    (entry) => statusFor(entry.studentId, entry.status) === "Late",
  ).length;
  const absentCount = teacherAttendance.filter(
    (entry) => statusFor(entry.studentId, entry.status) === "Absent",
  ).length;

  const changeTab = (next: string) => {
    setNotice(null);
    navigate(`/teacher/subject/${subject.id}/${next}`);
  };

  const cycleAttendance = (studentId: string, currentStatus: AttendanceStatus) => {
    const current = attendance[studentId] ?? currentStatus;
    const next =
      attendanceOrder[
        (attendanceOrder.indexOf(current) + 1) % attendanceOrder.length
      ];
    setAttendance((prev) => ({ ...prev, [studentId]: next }));
    setNotice(null);
  };

  const updateAccess = async (value: boolean) => {
    if (!activeAccount) return;
    setAccessOpen(value);
    setNotice(null);
    try {
      await request(activeAccount.user.id, `/subjects/instances/${subject.id}`, {
        method: "PATCH",
        body: { status: value ? "open" : "locked" },
      });
      setNotice(
        `Student access ${value ? "opened" : "closed"} for ${subject.displayName}.`,
      );
      await reload();
    } catch (error) {
      setAccessOpen(!value);
      setNotice(
        error instanceof Error
          ? error.message
          : "Could not update student access.",
      );
    }
  };

  const saveAttendance = async () => {
    if (!activeAccount) return;
    setSaving(true);
    setNotice(null);
    try {
      const records = teacherAttendance
        .map((entry) => {
          const enrollment = enrollments.find(
            (item) => item.studentId === entry.studentId,
          );
          if (!enrollment) return null;
          const status = statusFor(entry.studentId, entry.status);
          return {
            enrollmentId: enrollment.id,
            status: status.toLowerCase() as "present" | "late" | "absent",
          };
        })
        .filter(
          (
            record,
          ): record is {
            enrollmentId: string;
            status: "present" | "late" | "absent";
          } => record !== null,
        );
      if (sessionInfo) {
        await request(
          activeAccount.user.id,
          `/attendance/sessions/${sessionInfo.id}`,
          {
            method: "PUT",
            body: {
              topic: sessionInfo.topic,
              records,
            },
          },
        );
      } else {
        await request(
          activeAccount.user.id,
          `/instances/${subject.id}/attendance/sessions`,
          {
            method: "POST",
            body: {
              sessionDate: new Date().toISOString().slice(0, 10),
              topic: "Class session",
              records,
            },
          },
        );
      }
      setNotice(
        sessionInfo
          ? `Attendance saved for Session ${sessionInfo.sessionNumber}.`
          : "Attendance saved for a new session.",
      );
      await reload();
    } catch (error) {
      setNotice(
        error instanceof Error ? error.message : "Could not save attendance.",
      );
    } finally {
      setSaving(false);
    }
  };

  const openMaterial = (
    type: "notes" | "assignment" | "announcement",
    assignmentId?: string,
  ) => {
    if (type === "assignment") {
      if (assignmentId) {
        navigate(`/teacher/submissions/${subject.id}/${assignmentId}`);
      }
      return;
    }
    navigate(`/teacher/upload/${subject.id}/${type}`);
  };

  const sessionHeading = sessionInfo
    ? `Session ${sessionInfo.sessionNumber} • ${new Date(
        `${sessionInfo.date}T00:00:00Z`,
      ).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC",
      })}`
    : "No sessions recorded yet";

  return (
    <div className={styles.page}>
      <PageHeader
        backTo="/teacher/subjects"
        title={subject.displayName}
        subtitle={`${subject.term} • ${subject.studentsCount} Enrolled Students`}
      />
      <UnderlineTabs tabs={tabItems} value={tab} onChange={changeTab} />

      {notice ? <Notice>{notice}</Notice> : null}

      {tab === "content" ? (
        <div className={styles.tabContent}>
          <div className={styles.accessPill}>
            <span className={styles.accessPillText}>
              Student Access {accessOpen ? "Open" : "Closed"}
            </span>
            <Toggle
              checked={accessOpen}
              onChange={(value) => void updateAccess(value)}
            />
          </div>

          <div className={styles.statsGrid}>
            <Card className={styles.statCard}>
              <span className={styles.statNumber}>{subject.studentsCount}</span>
              <span className={styles.statLabel}>Enrolled Students</span>
            </Card>
            <Card className={styles.statCard}>
              <span className={styles.statNumber}>
                {subject.classAverage.toFixed(1)}%
              </span>
              <span className={styles.statLabel}>Class Average Grade</span>
            </Card>
            <Card className={styles.statCard}>
              <span className={styles.statNumber}>
                {subject.assessmentsCount}
              </span>
              <span className={styles.statLabel}>Total Assessments</span>
            </Card>
          </div>

          <SectionHeading
            title="Subject Materials & Updates"
            action={
              <Button
                label="Add Content"
                icon={Plus}
                size="sm"
                variant="secondary"
                onClick={() =>
                  navigate(`/teacher/upload/${subject.id}/notes`)
                }
              />
            }
          />

          <div className={styles.list}>
            {materials.length ? (
              materials.map((material) => {
                const Icon =
                  materialIcons[material.type] ?? FileText;
                const tone = subjectTones[material.tone];
                return (
                  <Card key={material.id} className={styles.materialCard}>
                    <span
                      className={styles.materialIcon}
                      style={{ backgroundColor: tone.bg, color: tone.fg }}
                    >
                      <Icon size={20} strokeWidth={2} />
                    </span>
                    <div className={styles.copy}>
                      <h3 className={styles.rowTitle}>{material.title}</h3>
                      <p className={styles.rowMeta}>{material.meta}</p>
                    </div>
                    <Button
                      label={material.actionLabel}
                      size="sm"
                      variant={
                        material.actionLabel === "Review"
                          ? "primary"
                          : "secondary"
                      }
                      onClick={() =>
                        openMaterial(material.type, material.assignmentId)
                      }
                    />
                  </Card>
                );
              })
            ) : (
              <EmptyState
                icon={FileText}
                title="No materials yet"
                message="Upload notes, assignments, or announcements for this subject."
                action={
                  <Button
                    label="Upload Notes"
                    size="sm"
                    onClick={() =>
                      navigate(`/teacher/upload/${subject.id}/notes`)
                    }
                  />
                }
              />
            )}
          </div>
        </div>
      ) : null}

      {tab === "grades" ? (
        <div className={styles.tabContent}>
          <Button
            label="Edit Grades"
            icon={Pencil}
            size="sm"
            onClick={() =>
              navigate(`/teacher/grade-select/${subject.id}`)
            }
            className={styles.selfStart}
          />

          {selectedAssessment ? (
            <>
              <div className={styles.assessmentBar}>
                <span className={styles.assessmentLabel}>Assessment</span>
                <select
                  className={styles.select}
                  value={selectedAssessment.id}
                  aria-label="Select assessment"
                  onChange={(event) =>
                    setSelectedAssessmentId(event.target.value)
                  }
                >
                  {assessments.map((assessment) => (
                    <option key={assessment.id} value={assessment.id}>
                      {assessment.title} ({assessment.maxScore} pts)
                    </option>
                  ))}
                </select>
                <Badge
                  label={`Class Average: ${selectedAssessment.classAverage.toFixed(1)}%`}
                  tone="neutral"
                />
              </div>

              <div className={styles.list}>
                {roster.map((student) => {
                  const score =
                    selectedAssessment.scores[student.id] ?? null;
                  const letter =
                    score === null
                      ? null
                      : letterForScore(score, selectedAssessment.maxScore);
                  return (
                    <Card key={student.id} className={styles.rosterCard}>
                      <Avatar initials={student.initials} />
                      <div className={styles.rosterCopy}>
                        <h3 className={styles.rosterName}>{student.name}</h3>
                        <p className={styles.rosterMeta}>
                          ID #{student.directoryId}
                        </p>
                      </div>
                      <div className={styles.scoreBlock}>
                        <span className={styles.scoreText}>
                          {score === null ? "–" : score} /{" "}
                          {selectedAssessment.maxScore}
                        </span>
                        <Badge
                          label={letter ?? "Not graded"}
                          tone={
                            letter?.startsWith("A") ? "success" : "neutral"
                          }
                        />
                      </div>
                    </Card>
                  );
                })}
              </div>
            </>
          ) : (
            <EmptyState
              icon={ClipboardCheck}
              title="No assessments yet"
              message="Create the first assessment for this subject to start entering grades."
              action={
                <Button
                  label="Create Assessment"
                  size="sm"
                  onClick={() =>
                    navigate(`/teacher/grade-select/${subject.id}`)
                  }
                />
              }
            />
          )}
        </div>
      ) : null}

      {tab === "attendance" ? (
        <div className={styles.tabContent}>
          <Button
            label={saving ? "Saving…" : "Save Attendance"}
            icon={Check}
            size="sm"
            disabled={saving || teacherAttendance.length === 0}
            onClick={() => void saveAttendance()}
            className={styles.selfStart}
          />
          <div className={styles.sessionHeader}>
            <h2 className={styles.sessionHeading}>{sessionHeading}</h2>
            <p className={styles.sessionHint}>
              Tap a status badge to cycle Present, Late, and Absent.
            </p>
          </div>
          <div className={styles.summaryBadges}>
            <Badge label={`${presentCount} Present`} tone="success" />
            <Badge label={`${lateCount} Late`} tone="warning" />
            <Badge label={`${absentCount} Absent`} tone="danger" />
          </div>

          <div className={styles.list}>
            {teacherAttendance.map((entry) => {
              const student = roster.find((item) => item.id === entry.studentId);
              if (!student) return null;
              const status = statusFor(entry.studentId, entry.status);
              return (
                <Card key={entry.studentId} className={styles.rosterCard}>
                  <Avatar initials={student.initials} />
                  <div className={styles.rosterCopy}>
                    <h3 className={styles.rosterName}>{student.name}</h3>
                    <p className={styles.rosterMeta}>
                      {entry.overallPercent}% overall ({entry.attendedLabel})
                    </p>
                  </div>
                  <button
                    type="button"
                    className={styles.statusButton}
                    onClick={() => cycleAttendance(entry.studentId, entry.status)}
                    title="Cycle attendance status"
                  >
                    <Badge
                      label={status}
                      tone={attendanceTone[status]}
                    />
                  </button>
                </Card>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}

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
  getRosterStudent,
  getSubject,
  letterForScore,
  mathClassRoster,
  teacherAssessments,
  teacherAttendanceRoster,
  teacherMaterials,
  type SubjectColor,
  type SubjectInstance,
} from "@tuition/shared";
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
  const subject = getSubject(params.subjectId ?? "math-a");
  const tab = parseTab(params.tab);
  return <TeacherSubjectContent key={subject.id} subject={subject} tab={tab} />;
}

function TeacherSubjectContent({
  subject,
  tab,
}: {
  subject: SubjectInstance;
  tab: TeacherTab;
}) {
  const navigate = useNavigate();

  const assessments = teacherAssessments.filter(
    (item) => item.subjectId === subject.id,
  );

  const [accessOpen, setAccessOpen] = useState(subject.status === "open");
  const [selectedAssessmentId, setSelectedAssessmentId] = useState(
    assessments[0]?.id ?? "",
  );
  const [attendance, setAttendance] = useState<
    Record<string, AttendanceStatus>
  >(() =>
    Object.fromEntries(
      teacherAttendanceRoster.map((entry) => [entry.studentId, entry.status]),
    ),
  );
  const [notice, setNotice] = useState<string | null>(null);

  const selectedAssessment =
    assessments.find((item) => item.id === selectedAssessmentId) ??
    assessments[0];

  const presentCount =
    19 +
    teacherAttendanceRoster.filter(
      (entry) => attendance[entry.studentId] === "Present",
    ).length;
  const lateCount = teacherAttendanceRoster.filter(
    (entry) => attendance[entry.studentId] === "Late",
  ).length;
  const absentCount = teacherAttendanceRoster.filter(
    (entry) => attendance[entry.studentId] === "Absent",
  ).length;

  const changeTab = (next: string) => {
    setNotice(null);
    navigate(`/teacher/subject/${subject.id}/${next}`);
  };

  const cycleAttendance = (studentId: string) => {
    setAttendance((prev) => {
      const current = prev[studentId] ?? "Present";
      const next =
        attendanceOrder[
          (attendanceOrder.indexOf(current) + 1) % attendanceOrder.length
        ];
      return { ...prev, [studentId]: next };
    });
    setNotice(null);
  };

  const openMaterial = (type: "notes" | "assignment" | "announcement", assignmentId?: string) => {
    if (type === "assignment") {
      navigate(
        `/teacher/submissions/${subject.id}/${assignmentId ?? "algebra-worksheet-1"}`,
      );
      return;
    }
    navigate(`/teacher/upload/${subject.id}/${type}`);
  };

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
              onChange={(value) => {
                setAccessOpen(value);
                setNotice(
                  `Student access ${value ? "opened" : "closed"} for ${subject.displayName}.`,
                );
              }}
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
            {subject.id === "math-a" ? (
              teacherMaterials.map((material) => {
                const Icon =
                  materialIcons[material.type] ?? FileText;
                const tone = subjectTones[material.tone as SubjectColor];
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
                {mathClassRoster.map((student) => {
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
            label="Save Attendance"
            icon={Check}
            size="sm"
            onClick={() => setNotice("Attendance saved for Session 18.")}
            className={styles.selfStart}
          />
          <div className={styles.sessionHeader}>
            <h2 className={styles.sessionHeading}>
              Session 18 • Dec 9, 2026
            </h2>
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
            {teacherAttendanceRoster.map((entry) => {
              const student = getRosterStudent(entry.studentId);
              const status = attendance[entry.studentId] ?? entry.status;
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
                    onClick={() => cycleAttendance(entry.studentId)}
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

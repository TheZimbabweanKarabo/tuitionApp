import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  CalendarX2,
  Calculator,
  CircleHelp,
  ClipboardCheck,
  ClipboardList,
  Download,
  FileText,
  Inbox,
  Sigma,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { AssignmentItem } from "@tuition/shared";
import { useWorkspaceSnapshot } from "../../context/WorkspaceContext";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Notice,
  PageHeader,
  PillFilters,
  SectionHeading,
  UnderlineTabs,
} from "../../components/ui";
import { subjectTones } from "../../components/subjectVisuals";
import styles from "./StudentSubjectPage.module.css";

const tabKeys = ["notes", "assignments", "grades", "attendance"] as const;
type SubjectTab = (typeof tabKeys)[number];

const tabItems: Array<{ key: SubjectTab; label: string }> = [
  { key: "notes", label: "Notes" },
  { key: "assignments", label: "Assignments" },
  { key: "grades", label: "Grades" },
  { key: "attendance", label: "Attendance" },
];

function parseTab(value: string | undefined): SubjectTab {
  return tabKeys.find((key) => key === value) ?? "notes";
}

const assignmentStatus: Record<
  AssignmentItem["status"],
  { label: string; tone: "success" | "warning" | "danger"; filter: string }
> = {
  pending: { label: "Pending", tone: "warning", filter: "Pending" },
  submitted: { label: "Submitted", tone: "success", filter: "Submitted" },
  "past-due": { label: "Past Due", tone: "danger", filter: "Past Due" },
};

const assignmentFilters = ["All", "Pending", "Submitted", "Past Due"];

const assignmentIcons: Record<AssignmentItem["status"], LucideIcon> = {
  pending: ClipboardList,
  submitted: ClipboardCheck,
  "past-due": CalendarX2,
};

const assessmentFilters = ["All", "Exams", "Quizzes"];

const assessmentIcons: Record<string, LucideIcon> = {
  exam: Calculator,
  assignment: ClipboardCheck,
  quiz: CircleHelp,
  diagnostic: Sigma,
};

export default function StudentSubjectPage() {
  const navigate = useNavigate();
  const params = useParams<{ subjectId: string; tab?: string }>();
  const snapshot = useWorkspaceSnapshot();
  const [notice, setNotice] = useState<string | null>(null);
  const [assignmentFilter, setAssignmentFilter] = useState("All");
  const [assessmentFilter, setAssessmentFilter] = useState("All");

  const subject =
    snapshot.subjects.find((item) => item.id === params.subjectId) ??
    snapshot.subjects[0];

  if (!subject) {
    return (
      <div className={styles.page}>
        <PageHeader
          backTo="/student/subjects"
          title="No subjects"
          subtitle="You are not enrolled in any subjects yet."
        />
        <EmptyState
          icon={Inbox}
          title="Nothing enrolled"
          message="Your subjects will appear here once an administrator enrolls you."
        />
      </div>
    );
  }

  const tab = parseTab(params.tab);
  const tone = subjectTones[subject.color];
  const locked = subject.status === "locked";

  const notes = snapshot.notesBySubject[subject.id] ?? [];
  const assignments = snapshot.assignmentsBySubject[subject.id] ?? [];
  const filteredAssignments = assignments.filter((assignment) => {
    if (assignmentFilter === "All") return true;
    return assignmentStatus[assignment.status].filter === assignmentFilter;
  });
  const assessments = snapshot.studentAssessmentsBySubject[subject.id] ?? [];
  const filteredAssessments = assessments.filter((assessment) => {
    if (assessmentFilter === "All") return true;
    if (assessmentFilter === "Exams") return assessment.category === "exam";
    return assessment.category === "quiz";
  });
  const sessions = snapshot.attendanceBySubject[subject.id] ?? [];
  const summary = snapshot.attendanceSummaryBySubject[subject.id];
  const attendancePercent = summary?.percent ?? subject.studentAttendance ?? 0;
  const attendedSessions =
    summary?.attendedSessions ??
    Math.round((attendancePercent / 100) * sessions.length);
  const totalSessions = summary?.totalSessions ?? sessions.length;

  const changeTab = (next: string) => {
    setNotice(null);
    navigate(`/student/subjects/${subject.id}/${next}`);
  };

  return (
    <div className={styles.page}>
      <PageHeader
        backTo="/student/subjects"
        title={subject.displayName}
        titleAccessory={<Badge label={subject.term} tone="neutral" />}
        subtitle={`${snapshot.account.fullName} • ${subject.teacher} • ${subject.term}`}
      />
      <UnderlineTabs
        tabs={tabItems}
        value={tab}
        onChange={changeTab}
      />

      {locked ? (
        <Notice tone="neutral">
          This subject is temporarily locked by your teacher. Downloads and new
          submissions are disabled until access is reopened.
        </Notice>
      ) : null}
      {notice ? <Notice>{notice}</Notice> : null}

      {tab === "notes" ? (
        <div className={styles.tabContent}>
          {notes.length ? (
            notes.map((note) => (
              <Card key={note.id} className={styles.materialCard}>
                <span
                  className={styles.materialIcon}
                  style={{ backgroundColor: tone.bg, color: tone.fg }}
                >
                  <FileText size={20} strokeWidth={2} />
                </span>
                <div className={styles.copy}>
                  <h3 className={styles.rowTitle}>{note.title}</h3>
                  <p className={styles.rowMeta}>
                    {note.fileType} • {note.size} • Uploaded {note.uploadedLabel}
                  </p>
                </div>
                <Button
                  label="Download"
                  icon={Download}
                  size="sm"
                  disabled={locked}
                  onClick={() =>
                    setNotice(`Downloading "${note.title}" (${note.size})...`)
                  }
                />
              </Card>
            ))
          ) : (
            <EmptyState
              icon={FileText}
              title="No notes published yet"
              message={`${subject.teacher} has not uploaded notes for this subject.`}
            />
          )}
        </div>
      ) : null}

      {tab === "assignments" ? (
        <div className={styles.tabContent}>
          <PillFilters
            options={assignmentFilters}
            value={assignmentFilter}
            onChange={setAssignmentFilter}
          />
          <div className={styles.list}>
            {filteredAssignments.length ? (
              filteredAssignments.map((assignment) => {
                const status = assignmentStatus[assignment.status];
                const Icon = assignmentIcons[assignment.status];
                return (
                  <Card key={assignment.id} className={styles.assignmentCard}>
                    <span
                      className={styles.materialIcon}
                      style={{ backgroundColor: tone.bg, color: tone.fg }}
                    >
                      <Icon size={20} strokeWidth={2} />
                    </span>
                    <div className={styles.copy}>
                      <h3 className={styles.rowTitle}>{assignment.title}</h3>
                      <p className={styles.rowMeta}>
                        {assignment.submittedLabel
                          ? `${assignment.submittedLabel} • ${assignment.points} pts`
                          : `${assignment.dueLabel} • ${assignment.points} pts`}
                      </p>
                      <Badge label={status.label} tone={status.tone} />
                    </div>
                    <Button
                      label={assignment.actionLabel}
                      size="sm"
                      variant={
                        assignment.actionLabel === "Open" ? "primary" : "secondary"
                      }
                      onClick={() =>
                        navigate(
                          `/student/subjects/${subject.id}/assignments/${assignment.id}`,
                        )
                      }
                    />
                  </Card>
                );
              })
            ) : (
              <EmptyState
                icon={Inbox}
                title="No assignments in this view"
                message="Try another status filter."
              />
            )}
          </div>
        </div>
      ) : null}

      {tab === "grades" ? (
        <div className={styles.tabContent}>
          <div className={styles.tabToolbar}>
            <h2 className={styles.tabTitle}>Assessment Breakdown</h2>
            <PillFilters
              options={assessmentFilters}
              value={assessmentFilter}
              onChange={setAssessmentFilter}
            />
          </div>
          <div className={styles.list}>
            {filteredAssessments.length ? (
              filteredAssessments.map((assessment) => {
                const Icon = assessmentIcons[assessment.category] ?? Calculator;
                return (
                  <Card key={assessment.id} className={styles.assessmentCard}>
                    <span
                      className={styles.materialIcon}
                      style={{ backgroundColor: tone.bg, color: tone.fg }}
                    >
                      <Icon size={20} strokeWidth={2} />
                    </span>
                    <div className={styles.copy}>
                      <h3 className={styles.rowTitle}>{assessment.title}</h3>
                      <p className={styles.rowMeta}>
                        {assessment.weightPercent}% weight • {assessment.gradedLabel}
                      </p>
                    </div>
                    <div className={styles.scoreBlock}>
                      <span className={styles.score}>
                        {assessment.score} / {assessment.maxScore}
                      </span>
                      <Badge
                        label={`${assessment.percent}%`}
                        tone={assessment.percent >= 90 ? "success" : "neutral"}
                      />
                    </div>
                  </Card>
                );
              })
            ) : (
              <EmptyState
                icon={Inbox}
                title="No assessments in this view"
                message="Try another category filter."
              />
            )}
          </div>
        </div>
      ) : null}

      {tab === "attendance" ? (
        <div className={styles.tabContent}>
          <Card className={styles.attendanceSummary}>
            <div className={styles.attendanceCopy}>
              <h2 className={styles.attendanceHeading}>Overall Attendance</h2>
              <p className={styles.rowMeta}>
                {attendedSessions} of {totalSessions} sessions attended
              </p>
            </div>
            <span className={styles.attendancePercent}>{attendancePercent}%</span>
          </Card>

          <SectionHeading title="Session Log" />
          {sessions.length ? (
            <div className={styles.list}>
              {sessions.map((session) => (
                <Card key={session.id} className={styles.sessionCard}>
                  <div className={styles.copy}>
                    <h3 className={styles.rowTitle}>
                      Session {session.sessionNumber} • {session.topic}
                    </h3>
                    <p className={styles.rowMeta}>{session.dateLabel}</p>
                  </div>
                  <Badge
                    label={session.status}
                    tone={
                      session.status === "Present"
                        ? "success"
                        : session.status === "Late"
                          ? "warning"
                          : "danger"
                    }
                  />
                </Card>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={Inbox}
              title="No session log yet"
              message="Attendance sessions will appear here once published."
            />
          )}
        </div>
      ) : null}
    </div>
  );
}

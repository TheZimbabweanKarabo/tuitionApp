import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { CalendarX2, Calculator, CircleHelp, ClipboardCheck, ClipboardList, Download, FileText, Inbox, Megaphone, Sigma } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { AssignmentItem } from "@tuition/shared";
import { useWorkspaceSnapshot } from "../../context/WorkspaceContext";
import { useAuth } from "../../context/AuthContext";
import { Badge, Button, Card, EmptyState, Notice, PageHeader, PillFilters, SectionHeading, UnderlineTabs } from "../../components/ui";
import { subjectTones } from "../../components/subjectVisuals";
import styles from "./StudentSubjectPage.module.css";

const tabKeys = ["notes", "assignments", "grades", "attendance", "announcements"] as const;
type SubjectTab = (typeof tabKeys)[number];

const tabItems: Array<{ key: SubjectTab; label: string }> = [
  { key: "notes", label: "Notes" },
  { key: "assignments", label: "Assignments" },
  { key: "grades", label: "Grades" },
  { key: "attendance", label: "Attendance" },
  { key: "announcements", label: "Announcements" },
];

function parseTab(value: string | undefined): SubjectTab {
  return tabKeys.find((key) => key === value) ?? "notes";
}

const assignmentStatus: Record<AssignmentItem["status"], { label: string; tone: "success" | "warning" | "danger"; filter: string }> = {
  pending: { label: "Pending", tone: "warning", filter: "Pending" },
  submitted: { label: "Submitted", tone: "success", filter: "Submitted" },
  "past-due": { label: "Past Due", tone: "danger", filter: "Past Due" },
};

const assignmentFilters = ["All", "Pending", "Submitted", "Past Due"];
const assignmentIcons: Record<AssignmentItem["status"], LucideIcon> = { pending: ClipboardList, submitted: ClipboardCheck, "past-due": CalendarX2 };
const assessmentFilters = ["All", "Exams", "Quizzes"];
const assessmentIcons: Record<string, LucideIcon> = { exam: Calculator, assignment: ClipboardCheck, quiz: CircleHelp, diagnostic: Sigma };

export default function StudentSubjectPage() {
  const navigate = useNavigate();
  const params = useParams<{ subjectId: string; tab?: string }>();
  const snapshot = useWorkspaceSnapshot();
  const { activeAccount, request } = useAuth();
  const [notice, setNotice] = useState<string | null>(null);
  const [assignmentFilter, setAssignmentFilter] = useState("All");
  const [assessmentFilter, setAssessmentFilter] = useState("All");
  const [openAnnouncementId, setOpenAnnouncementId] = useState<string | null>(null);

  const subject = snapshot.subjects.find((item) => item.id === params.subjectId) ?? snapshot.subjects[0];

  if (!subject) {
    return (
      <div className={styles.page}>
        <PageHeader backTo="/student/subjects" title="No subjects" subtitle="You are not enrolled in any subjects yet." />
        <EmptyState icon={Inbox} title="Nothing enrolled" message="Your subjects will appear here once an administrator enrolls you." />
      </div>
    );
  }

  const tab = parseTab(params.tab);
  const tone = subjectTones[subject.color];
  const locked = subject.status === "locked";
  const notes = (snapshot.notesBySubject ?? {})[subject.id] ?? [];
  const assignments = (snapshot.assignmentsBySubject ?? {})[subject.id] ?? [];
  const filteredAssignments = assignments.filter((assignment) => assignmentFilter === "All" || assignmentStatus[assignment.status].filter === assignmentFilter);
  const assessments = (snapshot.studentAssessmentsBySubject ?? {})[subject.id] ?? [];
  const filteredAssessments = assessments.filter((assessment) => {
    if (assessmentFilter === "All") return true;
    if (assessmentFilter === "Exams") return assessment.category === "exam";
    return assessment.category === "quiz";
  });
  const sessions = (snapshot.attendanceBySubject ?? {})[subject.id] ?? [];
  const summary = (snapshot.attendanceSummaryBySubject ?? {})[subject.id];
  const attendancePercent = summary?.percent ?? subject.studentAttendance ?? 0;
  const attendedSessions = summary?.attendedSessions ?? Math.round((attendancePercent / 100) * sessions.length);
  const totalSessions = summary?.totalSessions ?? sessions.length;
  const announcements = (snapshot.announcementsBySubject ?? {})[subject.id] ?? [];
  const openAnnouncement = announcements.find((item) => item.id === openAnnouncementId) ?? null;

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
      <UnderlineTabs tabs={tabItems} value={tab} onChange={changeTab} />

      {locked ? <Notice tone="neutral">This subject is temporarily locked by your teacher. Downloads and new submissions are disabled until access is reopened.</Notice> : null}
      {notice ? <Notice>{notice}</Notice> : null}

      {tab === "notes" ? (
        <div className={styles.tabContent}>
          {notes.length ? (
            notes.map((note) => (
              <Card key={note.id} className={styles.materialCard}>
                <span className={styles.materialIcon} style={{ backgroundColor: tone.bg, color: tone.fg }}><FileText size={20} strokeWidth={2} /></span>
                <div className={styles.copy}>
                  <h3 className={styles.rowTitle}>{note.title}</h3>
                  <p className={styles.rowMeta}>{note.fileType} • {note.size} • Uploaded {note.uploadedLabel}</p>
                </div>
                <Button label="Download" icon={Download} size="sm" disabled={locked || !note.fileId} onClick={async () => {
                  if (!activeAccount || !note.fileId) return;
                  try {
                    const data = await request<{ url: string; file: { originalName: string } }>(activeAccount.user.id, `/files/${note.fileId}/download`);
                    window.open(data.url, "_blank", "noopener,noreferrer");
                  } catch (error) {
                    setNotice(error instanceof Error ? error.message : "Could not download file.");
                  }
                }} />
              </Card>
            ))
          ) : (
            <EmptyState icon={FileText} title="No notes published yet" message={`${subject.teacher} has not uploaded notes for this subject.`} />
          )}
        </div>
      ) : null}

      {tab === "assignments" ? (
        <div className={styles.tabContent}>
          <PillFilters options={assignmentFilters} value={assignmentFilter} onChange={setAssignmentFilter} />
          <div className={styles.list}>
            {filteredAssignments.length ? filteredAssignments.map((assignment) => {
              const status = assignmentStatus[assignment.status];
              const Icon = assignmentIcons[assignment.status];
              return (
                <Card key={assignment.id} className={styles.assignmentCard}>
                  <span className={styles.materialIcon} style={{ backgroundColor: tone.bg, color: tone.fg }}><Icon size={20} strokeWidth={2} /></span>
                  <div className={styles.copy}>
                    <h3 className={styles.rowTitle}>{assignment.title}</h3>
                    <p className={styles.rowMeta}>{assignment.submittedLabel ? `${assignment.submittedLabel} • ${assignment.points} pts` : `${assignment.dueLabel} • ${assignment.points} pts`}</p>
                    <Badge label={status.label} tone={status.tone} />
                  </div>
                  <Button label={assignment.actionLabel} size="sm" variant={assignment.actionLabel === "Open" ? "primary" : "secondary"} onClick={() => navigate(`/student/subjects/${subject.id}/assignments/${assignment.id}`)} />
                </Card>
              );
            }) : <EmptyState icon={Inbox} title="No assignments in this view" message="Try another status filter." />}
          </div>
        </div>
      ) : null}

      {tab === "grades" ? (
        <div className={styles.tabContent}>
          <PillFilters options={assessmentFilters} value={assessmentFilter} onChange={setAssessmentFilter} />
          <div className={styles.list}>
            {filteredAssessments.length ? filteredAssessments.map((assessment) => {
              const Icon = assessmentIcons[assessment.category] ?? ClipboardCheck;
              return (
                <Card key={assessment.id} className={styles.gradeCard}>
                  <span className={styles.materialIcon} style={{ backgroundColor: tone.bg, color: tone.fg }}><Icon size={20} strokeWidth={2} /></span>
                  <div className={styles.copy}>
                    <h3 className={styles.rowTitle}>{assessment.title}</h3>
                    <p className={styles.rowMeta}>Weight {assessment.weightPercent}% • {assessment.gradedLabel}</p>
                  </div>
                  <div className={styles.gradeResult}>
                    <span className={styles.gradeScore}>{assessment.score}/{assessment.maxScore}</span>
                    <Badge label={assessment.letter} tone={assessment.letter.startsWith("A") ? "success" : assessment.letter.startsWith("B") ? "neutral" : "warning"} />
                  </div>
                </Card>
              );
            }) : <EmptyState icon={Inbox} title="No assessments in this view" message="Try another category filter." />}
          </div>
        </div>
      ) : null}

      {tab === "attendance" ? (
        <div className={styles.tabContent}>
          <Card className={styles.attendanceSummary}>
            <div className={styles.attendanceCopy}>
              <h2 className={styles.attendanceHeading}>Overall Attendance</h2>
              <p className={styles.rowMeta}>{attendedSessions} of {totalSessions} sessions attended{summary?.excused ? ` • ${summary.excused} excused` : ""}</p>
            </div>
            <span className={styles.attendancePercent}>{attendancePercent}%</span>
          </Card>
          <SectionHeading title="Session Log" />
          {sessions.length ? (
            <div className={styles.list}>
              {sessions.map((session) => (
                <Card key={session.id} className={styles.sessionCard}>
                  <div className={styles.copy}>
                    <h3 className={styles.rowTitle}>Session {session.sessionNumber} • {session.topic}</h3>
                    <p className={styles.rowMeta}>{session.dateLabel}</p>
                  </div>
                  <Badge label={session.status} tone={session.status === "Present" ? "success" : session.status === "Late" ? "warning" : session.status === "Absent" ? "danger" : "neutral"} />
                </Card>
              ))}
            </div>
          ) : <EmptyState icon={Inbox} title="No session log yet" message="Attendance sessions will appear here once published." />}
        </div>
      ) : null}

      {tab === "announcements" ? (
        <div className={styles.tabContent}>
          <SectionHeading title="Announcements" />
          <div className={styles.list}>
            {announcements.length ? announcements.map((announcement) => (
              <button key={announcement.id} type="button" className={styles.announcementButton} onClick={() => setOpenAnnouncementId(announcement.id)}>
                <Card className={styles.sessionCard}>
                  <div className={styles.copy}>
                    <h3 className={styles.rowTitle}>{announcement.title}</h3>
                    <p className={styles.rowMeta}>Posted {new Date(announcement.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</p>
                  </div>
                  <Badge label="View" tone="neutral" />
                </Card>
              </button>
            )) : <EmptyState icon={Megaphone} title="No announcements yet" message="Announcements from your teacher will appear here." />}
          </div>
        </div>
      ) : null}

      {openAnnouncement ? (
        <div className={styles.modalBackdrop} role="dialog" aria-modal="true" aria-label={openAnnouncement.title} onClick={() => setOpenAnnouncementId(null)}>
          <Card className={styles.modalCard}>
            <div onClick={(e) => e.stopPropagation()}>
              <div className={styles.modalHeader}>
                <div>
                  <p className={styles.rowMeta}>Announcement</p>
                  <h2 className={styles.modalTitle}>{openAnnouncement.title}</h2>
                </div>
                <Button label="Close" size="sm" variant="secondary" onClick={() => setOpenAnnouncementId(null)} />
              </div>
              <p className={styles.modalBody}>{openAnnouncement.body}</p>
            </div>
          </Card>
        </div>
      ) : null}
    </div>
  );
}

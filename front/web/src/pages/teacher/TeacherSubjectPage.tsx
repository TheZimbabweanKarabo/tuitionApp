import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Check,
  ClipboardCheck,
  ClipboardList,
  Download,
  FileText,
  Megaphone,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { letterForScore, type SubjectInstance } from "@tuition/shared";
import { useAuth } from "../../context/AuthContext";
import { useWorkspace, useWorkspaceSnapshot } from "../../context/WorkspaceContext";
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

const tabKeys = ["content", "grades", "attendance", "announcements", "comments"] as const;
type TeacherTab = (typeof tabKeys)[number];

const tabItems: Array<{ key: TeacherTab; label: string }> = [
  { key: "content", label: "Content" },
  { key: "grades", label: "Grades" },
  { key: "attendance", label: "Attendance" },
  { key: "announcements", label: "Announcements" },
  { key: "comments", label: "Comments" },
];

function parseTab(value: string | undefined): TeacherTab {
  return tabKeys.find((key) => key === value) ?? "content";
}

const attendanceOptions = ["Present", "Late", "Absent", "Excused"] as const;
type AttendanceStatus = (typeof attendanceOptions)[number];

const materialIcons: Record<string, LucideIcon> = {
  notes: FileText,
  assignment: ClipboardList,
  announcement: Megaphone,
};

const attendanceTone: Record<AttendanceStatus | "Not recorded", "success" | "warning" | "danger" | "neutral"> = {
  Present: "success",
  Late: "warning",
  Absent: "danger",
  Excused: "neutral",
  "Not recorded": "neutral",
};

interface SessionDetail {
  session: { id: string; sessionDate: string; topic?: string | null };
  items: Array<{
    enrollmentId: string;
    studentId: string;
    name: string;
    directoryId: string;
    status: "present" | "late" | "absent" | "excused" | null;
  }>;
}

function localToday() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function labelForApiStatus(status: AttendanceStatus | "Not recorded") {
  return status === "Not recorded" ? null : (status.toLowerCase() as "present" | "late" | "absent" | "excused");
}

function labelFromApiStatus(status: "present" | "late" | "absent" | "excused" | null): AttendanceStatus | "Not recorded" {
  if (!status) return "Not recorded";
  return (status.charAt(0).toUpperCase() + status.slice(1)) as AttendanceStatus;
}

export default function TeacherSubjectPage() {
  const params = useParams<{ subjectId: string; tab?: string }>();
  const snapshot = useWorkspaceSnapshot();
  const subject = snapshot.subjects.find((item) => item.id === params.subjectId);

  if (!subject) {
    return (
      <div className={styles.page}>
        <PageHeader backTo="/teacher/subjects" title="Subject unavailable" subtitle="This subject instance was not found for your account." />
        <EmptyState icon={FileText} title="Subject not found" message="Return to your subjects and choose another instance." />
      </div>
    );
  }

  return <TeacherSubjectContent key={subject.id} subject={subject} tab={parseTab(params.tab)} />;
}

function TeacherSubjectContent({ subject, tab }: { subject: SubjectInstance; tab: TeacherTab }) {
  const navigate = useNavigate();
  const snapshot = useWorkspaceSnapshot();
  const { activeAccount, request } = useAuth();
  const { reload } = useWorkspace();

  const assessments = snapshot.teacherAssessments.filter((item) => item.subjectId === subject.id);
  const roster = (snapshot.studentRosterBySubject ?? {})[subject.id] ?? [];
  const materials = (snapshot.teacherMaterialsBySubject ?? {})[subject.id] ?? [];
  const enrollments = (snapshot.enrollmentsBySubject ?? {})[subject.id] ?? [];
  const sessions = (snapshot.attendanceSessionsBySubject ?? {})[subject.id] ?? [];
  const announcements = (snapshot.announcementsBySubject ?? {})[subject.id] ?? [];
  const comments = (snapshot.subjectCommentsBySubject ?? {})[subject.id] ?? [];
  const commentRows = comments.length
    ? comments
    : enrollments.map((enrollment) => {
        const student = roster.find((person) => person.id === enrollment.studentId);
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

  const [accessOpen, setAccessOpen] = useState(subject.status === "open");
  const [selectedAssessmentId, setSelectedAssessmentId] = useState(assessments[0]?.id ?? "");
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [commentSavingId, setCommentSavingId] = useState<string | null>(null);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [creatingSession, setCreatingSession] = useState(false);
  const [sessionDate, setSessionDate] = useState(localToday());
  const [sessionTopic, setSessionTopic] = useState("");
  const [sessionDetail, setSessionDetail] = useState<SessionDetail | null>(null);
  const [sessionLoading, setSessionLoading] = useState(false);
  const [draftStatuses, setDraftStatuses] = useState<Record<string, AttendanceStatus | "Not recorded">>({});
  const [announcementOpen, setAnnouncementOpen] = useState<(typeof announcements)[number] | null>(null);

  const selectedAssessment = assessments.find((item) => item.id === selectedAssessmentId) ?? assessments[0];
  const selectedSession = sessions.find((session) => session.id === selectedSessionId) ?? null;

  useEffect(() => {
    if (!activeAccount || !selectedSessionId) {
      setSessionDetail(null);
      return;
    }
    let cancelled = false;
    setSessionLoading(true);
    void request<SessionDetail>(activeAccount.user.id, `/attendance/sessions/${selectedSessionId}`)
      .then((data) => {
        if (cancelled) return;
        setSessionDetail(data);
        setDraftStatuses(Object.fromEntries(data.items.map((item) => [item.enrollmentId, labelFromApiStatus(item.status)])));
      })
      .catch((error) => {
        if (!cancelled) setNotice(error instanceof Error ? error.message : "Could not load attendance session.");
      })
      .finally(() => {
        if (!cancelled) setSessionLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeAccount, request, selectedSessionId]);

  const changeTab = (next: string) => {
    setNotice(null);
    navigate(`/teacher/subject/${subject.id}/${next}`);
  };

  const openNewSession = () => {
    setCreatingSession(true);
    setSelectedSessionId(null);
    setSessionDetail(null);
    setSessionDate(localToday());
    setSessionTopic("");
    setDraftStatuses(Object.fromEntries(enrollments.map((enrollment) => [enrollment.id, "Not recorded"])));
    setNotice(null);
  };

  const openSession = (sessionId: string) => {
    setCreatingSession(false);
    setSelectedSessionId(sessionId);
    setNotice(null);
  };

  const setStatus = (enrollmentId: string, status: AttendanceStatus) => {
    setDraftStatuses((prev) => ({ ...prev, [enrollmentId]: status }));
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
      setNotice(`Student access ${value ? "opened" : "closed"} for ${subject.displayName}.`);
      await reload();
    } catch (error) {
      setAccessOpen(!value);
      setNotice(error instanceof Error ? error.message : "Could not update student access.");
    }
  };

  const saveAttendance = async () => {
    if (!activeAccount) return;
    const records = enrollments.map((enrollment) => {
      const status = draftStatuses[enrollment.id];
      if (!status || status === "Not recorded") return null;
      return { enrollmentId: enrollment.id, status: labelForApiStatus(status) as "present" | "late" | "absent" | "excused" };
    });
    if (records.some((record) => record === null)) {
      setNotice("Mark every student as Present, Late, Absent, or Excused before saving.");
      return;
    }
    setSaving(true);
    setNotice(null);
    try {
      if (selectedSession) {
        await request(activeAccount.user.id, `/attendance/sessions/${selectedSession.id}`, {
          method: "PUT",
          body: { topic: sessionTopic || selectedSession.topic, records },
        });
        setNotice(`Attendance saved for Session ${selectedSession.sessionNumber}.`);
      } else {
        await request(activeAccount.user.id, `/instances/${subject.id}/attendance/sessions`, {
          method: "POST",
          body: { sessionDate, topic: sessionTopic.trim() || "Class session", records },
        });
        setNotice("Attendance saved.");
        setCreatingSession(false);
      }
      await reload();
      setSelectedSessionId(null);
      setSessionDetail(null);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not save attendance.");
    } finally {
      setSaving(false);
    }
  };

  const openMaterial = (type: "notes" | "assignment" | "announcement", assignmentId?: string) => {
    if (type === "assignment") {
      if (assignmentId) navigate(`/teacher/submissions/${subject.id}/${assignmentId}`);
      return;
    }
    navigate(`/teacher/upload/${subject.id}/${type}`);
  };

  const saveComment = async (enrollmentId: string) => {
    if (!activeAccount) return;
    setCommentSavingId(enrollmentId);
    setNotice(null);
    try {
      const raw = commentDrafts[enrollmentId];
      const comment = (raw ?? comments.find((item) => item.enrollmentId === enrollmentId)?.comment ?? "").trim();
      await request(activeAccount.user.id, `/enrollments/${enrollmentId}/comment`, {
        method: "PUT",
        body: { comment: comment || null }
      });
      setNotice(comment ? "Comment saved." : "Comment cleared.");
      await reload();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not save comment.");
    } finally {
      setCommentSavingId(null);
    }
  };

  const downloadFile = async (fileId: string, fallbackName: string) => {
    if (!activeAccount) return;
    try {
      const data = await request<{ url: string; file: { originalName: string } }>(activeAccount.user.id, `/files/${fileId}/download`);
      window.open(data.url, "_blank", "noopener,noreferrer");
      setNotice(`Downloading ${data.file.originalName || fallbackName}...`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not download file.");
    }
  };

  const deleteMaterial = async (materialId: string, title: string) => {
    if (!activeAccount) return;
    if (!window.confirm(`Delete "${title}"? This removes it for students.`)) return;
    try {
      await request(activeAccount.user.id, `/materials/${materialId}`, { method: "DELETE" });
      setNotice(`Deleted "${title}".`);
      await reload();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not delete material.");
    }
  };

  const deleteFile = async (fileId: string, name: string) => {
    if (!activeAccount) return;
    if (!window.confirm(`Delete "${name}"? This removes the uploaded file.`)) return;
    try {
      await request(activeAccount.user.id, `/files/${fileId}`, { method: "DELETE" });
      setNotice(`Deleted "${name}".`);
      await reload();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not delete file.");
    }
  };

  const attendanceRows = creatingSession
    ? enrollments.map((enrollment) => {
        const student = roster.find((item) => item.id === enrollment.studentId);
        return {
          enrollmentId: enrollment.id,
          studentId: enrollment.studentId,
          name: student?.name ?? "Student",
          directoryId: student?.directoryId ?? "—",
          status: draftStatuses[enrollment.id] ?? "Not recorded",
        };
      })
    : (sessionDetail?.items.map((item) => ({
        enrollmentId: item.enrollmentId,
        studentId: item.studentId,
        name: item.name,
        directoryId: item.directoryId,
        status: draftStatuses[item.enrollmentId] ?? labelFromApiStatus(item.status),
      })) ?? []);

  const presentCount = attendanceRows.filter((row) => row.status === "Present").length;
  const lateCount = attendanceRows.filter((row) => row.status === "Late").length;
  const absentCount = attendanceRows.filter((row) => row.status === "Absent").length;
  const excusedCount = attendanceRows.filter((row) => row.status === "Excused").length;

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
            <span className={styles.accessPillText}>Student Access {accessOpen ? "Open" : "Closed"}</span>
            <Toggle checked={accessOpen} onChange={(value) => void updateAccess(value)} />
          </div>

          <div className={styles.statsGrid}>
            <Card className={styles.statCard}><span className={styles.statNumber}>{subject.studentsCount}</span><span className={styles.statLabel}>Enrolled Students</span></Card>
            <Card className={styles.statCard}><span className={styles.statNumber}>{subject.classAverage.toFixed(1)}%</span><span className={styles.statLabel}>Class Average Grade</span></Card>
            <Card className={styles.statCard}><span className={styles.statNumber}>{subject.assessmentsCount}</span><span className={styles.statLabel}>Total Assessments</span></Card>
          </div>

          <SectionHeading
            title="Subject Materials"
            action={<Button label="Add Content" icon={Plus} size="sm" variant="secondary" onClick={() => navigate(`/teacher/upload/${subject.id}/notes`)} />}
          />

          <div className={styles.list}>
            {materials.length ? (
              materials.map((material) => {
                const Icon = materialIcons[material.type] ?? FileText;
                const tone = subjectTones[material.tone];
                return (
                  <Card key={material.id} className={styles.materialCard}>
                    <span className={styles.materialIcon} style={{ backgroundColor: tone.bg, color: tone.fg }}>
                      <Icon size={20} strokeWidth={2} />
                    </span>
                    <div className={styles.copy}>
                      <h3 className={styles.rowTitle}>{material.title}</h3>
                      <p className={styles.rowMeta}>{material.meta}</p>
                    </div>
                    {material.fileId ? (
                      <Button label="Download" icon={Download} size="sm" variant="secondary" onClick={() => void downloadFile(material.fileId!, material.title)} />
                    ) : null}
                    {material.type === "notes" && material.fileId ? (
                      <Button label="Delete file" icon={Trash2} size="sm" variant="ghost" onClick={() => void deleteFile(material.fileId!, material.title)} />
                    ) : null}
                    {material.type === "notes" ? (
                      <Button label="Delete" icon={Trash2} size="sm" variant="ghost" onClick={() => void deleteMaterial(material.id, material.title)} />
                    ) : null}
                    <Button
                      label={material.actionLabel}
                      size="sm"
                      variant={material.actionLabel === "Review" ? "primary" : "secondary"}
                      onClick={() => openMaterial(material.type, material.assignmentId)}
                    />
                  </Card>
                );
              })
            ) : (
              <EmptyState
                icon={FileText}
                title="No materials yet"
                message="Upload notes or assignments for this subject."
                action={<Button label="Upload Notes" size="sm" onClick={() => navigate(`/teacher/upload/${subject.id}/notes`)} />}
              />
            )}
          </div>
        </div>
      ) : null}

      {tab === "grades" ? (
        <div className={styles.tabContent}>
          <Button label="Edit Grades" icon={Pencil} size="sm" onClick={() => navigate(`/teacher/grade-select/${subject.id}`)} className={styles.selfStart} />
          {selectedAssessment ? (
            <>
              <div className={styles.assessmentBar}>
                <span className={styles.assessmentLabel}>Assessment</span>
                <select className={styles.select} value={selectedAssessment.id} aria-label="Select assessment" onChange={(event) => setSelectedAssessmentId(event.target.value)}>
                  {assessments.map((assessment) => (
                    <option key={assessment.id} value={assessment.id}>{assessment.title} ({assessment.maxScore} pts)</option>
                  ))}
                </select>
                <Badge label={`Class Average: ${selectedAssessment.classAverage.toFixed(1)}%`} tone="neutral" />
              </div>
              <div className={styles.list}>
                {roster.map((student) => {
                  const score = selectedAssessment.scores[student.id] ?? null;
                  const letter = score === null ? null : letterForScore(score, selectedAssessment.maxScore);
                  return (
                    <Card key={student.id} className={styles.rosterCard}>
                      <Avatar initials={student.initials} />
                      <div className={styles.rosterCopy}>
                        <h3 className={styles.rosterName}>{student.name}</h3>
                        <p className={styles.rosterMeta}>ID #{student.directoryId}</p>
                      </div>
                      <div className={styles.scoreBlock}>
                        <span className={styles.scoreText}>{score === null ? "–" : score} / {selectedAssessment.maxScore}</span>
                        <Badge label={letter ?? "Not graded"} tone={letter?.startsWith("A") ? "success" : "neutral"} />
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
              action={<Button label="Create Assessment" size="sm" onClick={() => navigate(`/teacher/grade-select/${subject.id}`)} />}
            />
          )}
        </div>
      ) : null}

      {tab === "comments" ? (
        <div className={styles.tabContent}>
          <SectionHeading title="Subject comments" meta="Visible to the student, assigned teachers, and admins" />
          {commentRows.length ? (
            <div className={styles.list}>
              {commentRows.map((comment) => {
                const draft = commentDrafts[comment.enrollmentId] ?? comment.comment ?? "";
                return (
                  <Card key={comment.enrollmentId} className={styles.commentCard}>
                    <div className={styles.rosterCopy}>
                      <h3 className={styles.rosterName}>{comment.studentName}</h3>
                      <p className={styles.rosterMeta}>ID #{comment.directoryId}</p>
                      <textarea
                        className={styles.commentInput}
                        value={draft}
                        onChange={(event) => setCommentDrafts((prev) => ({ ...prev, [comment.enrollmentId]: event.target.value }))}
                        placeholder="Add a comment for this student (visible to the student, assigned teachers, and admins)"
                        rows={3}
                        aria-label={`Comment for ${comment.studentName}`}
                      />
                      <div className={styles.commentActions}>
                        <span className={styles.commentMeta}>{comment.authorName ? `Last by ${comment.authorName}` : "No comment yet"}</span>
                        <Button label={commentSavingId === comment.enrollmentId ? "Saving…" : "Save comment"} size="sm" variant="secondary" disabled={commentSavingId === comment.enrollmentId} onClick={() => void saveComment(comment.enrollmentId)} />
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          ) : (
            <EmptyState icon={FileText} title="No enrolled students" message="Enroll students before leaving subject comments." />
          )}
        </div>
      ) : null}

      {tab === "attendance" ? (
        <div className={styles.tabContent}>
          <div className={styles.attendanceActions}>
            <Button label="Record new session" icon={Plus} size="sm" onClick={openNewSession} />
            {(creatingSession || selectedSession) ? <Button label={saving ? "Saving…" : "Save"} icon={Check} size="sm" variant="secondary" disabled={saving} onClick={() => void saveAttendance()} /> : null}
          </div>

          {!creatingSession && !selectedSession ? (
            sessions.length ? (
              <div className={styles.list}>
                {sessions.map((session) => (
                  <button key={session.id} type="button" className={styles.sessionRowButton} onClick={() => openSession(session.id)}>
                    <Card className={styles.sessionCardRow}>
                      <div className={styles.copy}>
                        <h3 className={styles.rowTitle}>Session {session.sessionNumber} • {session.topic}</h3>
                        <p className={styles.rowMeta}>{new Date(`${session.date}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })}</p>
                      </div>
                      <div className={styles.summaryBadges}>
                        <Badge label={`${session.present} Present`} tone="success" />
                        <Badge label={`${session.late} Late`} tone="warning" />
                        <Badge label={`${session.absent} Absent`} tone="danger" />
                        <Badge label={`${session.excused} Excused`} tone="neutral" />
                      </div>
                    </Card>
                  </button>
                ))}
              </div>
            ) : (
              <EmptyState icon={ClipboardCheck} title="No attendance sessions yet" message="Record the first session to start tracking attendance." action={<Button label="Record new session" size="sm" onClick={openNewSession} />} />
            )
          ) : (
            <>
              <div className={styles.sessionEditorHeader}>
                <div className={styles.sessionHeader}>
                  <h2 className={styles.sessionHeading}>{creatingSession ? "New attendance session" : `Session ${selectedSession?.sessionNumber} • ${selectedSession?.topic ?? "Class session"}`}</h2>
                  <p className={styles.sessionHint}>{creatingSession ? "Choose the session date, mark each student, then save." : "Update a student's status and save changes."}</p>
                </div>
                <Button label="Back to sessions" size="sm" variant="ghost" onClick={() => { setCreatingSession(false); setSelectedSessionId(null); setSessionDetail(null); }} />
              </div>

              {creatingSession ? (
                <div className={styles.sessionFormRow}>
                  <label className={styles.fieldGroup}>
                    <span className={styles.assessmentLabel}>Session date</span>
                    <input className={styles.dateInput} type="date" value={sessionDate} onChange={(e) => setSessionDate(e.target.value)} />
                  </label>
                  <label className={styles.fieldGroup}>
                    <span className={styles.assessmentLabel}>Topic (optional)</span>
                    <input className={styles.dateInput} type="text" value={sessionTopic} onChange={(e) => setSessionTopic(e.target.value)} placeholder="Class session" />
                  </label>
                </div>
              ) : null}

              <div className={styles.summaryBadges}>
                <Badge label={`${presentCount} Present`} tone="success" />
                <Badge label={`${lateCount} Late`} tone="warning" />
                <Badge label={`${absentCount} Absent`} tone="danger" />
                <Badge label={`${excusedCount} Excused`} tone="neutral" />
              </div>

              {sessionLoading ? <p className={styles.rowMeta}>Loading session…</p> : (
                <div className={styles.list}>
                  {attendanceRows.map((row) => (
                    <Card key={row.enrollmentId} className={styles.rosterCard}>
                      <Avatar initials={row.name.split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase()} />
                      <div className={styles.rosterCopy}>
                        <h3 className={styles.rosterName}>{row.name}</h3>
                        <p className={styles.rosterMeta}>ID #{row.directoryId}</p>
                      </div>
                      <div className={styles.statusChoices}>
                        {attendanceOptions.map((option) => (
                          <button
                            key={option}
                            type="button"
                            className={styles.statusChoiceButton}
                            aria-pressed={row.status === option}
                            onClick={() => setStatus(row.enrollmentId, option)}
                          >
                            <Badge label={option} tone={attendanceTone[option]} />
                          </button>
                        ))}
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      ) : null}

      {tab === "announcements" ? (
        <div className={styles.tabContent}>
          <SectionHeading
            title="Announcements"
            action={<Button label="Post announcement" icon={Plus} size="sm" variant="secondary" onClick={() => navigate(`/teacher/upload/${subject.id}/announcement`)} />}
          />
          <div className={styles.list}>
            {announcements.length ? announcements.map((announcement) => (
              <button key={announcement.id} type="button" className={styles.sessionRowButton} onClick={() => setAnnouncementOpen(announcement)}>
                <Card className={styles.sessionCardRow}>
                  <div className={styles.copy}>
                    <h3 className={styles.rowTitle}>{announcement.title}</h3>
                    <p className={styles.rowMeta}>Posted {new Date(announcement.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</p>
                  </div>
                  <Badge label="View" tone="neutral" />
                </Card>
              </button>
            )) : (
              <EmptyState icon={Megaphone} title="No announcements yet" message="Post an announcement to notify this class." action={<Button label="Post announcement" size="sm" onClick={() => navigate(`/teacher/upload/${subject.id}/announcement`)} />} />
            )}
          </div>
        </div>
      ) : null}

      {announcementOpen ? (
        <div className={styles.modalBackdrop} role="dialog" aria-modal="true" aria-label={announcementOpen.title} onClick={() => setAnnouncementOpen(null)}>
          <Card className={styles.modalCard}>
            <div onClick={(e) => e.stopPropagation()}>
              <div className={styles.modalHeader}>
                <div>
                  <p className={styles.rowMeta}>Announcement</p>
                  <h2 className={styles.modalTitle}>{announcementOpen.title}</h2>
                </div>
                <Button label="Close" size="sm" variant="secondary" onClick={() => setAnnouncementOpen(null)} />
              </div>
              <p className={styles.modalBody}>{announcementOpen.body}</p>
            </div>
          </Card>
        </div>
      ) : null}
    </div>
  );
}

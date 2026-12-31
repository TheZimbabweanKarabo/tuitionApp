import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Download, Search, Trash2 } from "lucide-react";
import { DueCountdown } from "../../components/DueCountdown";
import { useWorkspace, useWorkspaceSnapshot } from "../../context/WorkspaceContext";
import { useAuth } from "../../context/AuthContext";
import { Avatar, Button, Card, EmptyState, Notice, PageHeader, SearchField } from "../../components/ui";
import styles from "./TeacherSubmissionsPage.module.css";

function localDateTimeInputValue(date = new Date()) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function TeacherSubmissionsPage() {
  const navigate = useNavigate();
  const params = useParams<{ subjectId: string; assignmentId: string }>();
  const snapshot = useWorkspaceSnapshot();
  const { activeAccount, request } = useAuth();
  const { reload } = useWorkspace();
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [extending, setExtending] = useState(false);
  const [dueAtInput, setDueAtInput] = useState(localDateTimeInputValue(new Date(Date.now() + 24 * 60 * 60 * 1000)));

  const subject = snapshot.subjects.find((item) => item.id === params.subjectId);
  const assignmentId = params.assignmentId ?? "";
  const detail = snapshot.assignmentDetails[assignmentId];
  const roster = subject ? ((snapshot.studentRosterBySubject ?? {})[subject.id] ?? []) : [];
  const studentById = new Map(roster.map((student) => [student.id, student]));
  const rows = snapshot.submissionRoster[assignmentId] ?? [];

  const filtered = rows.filter((entry) => {
    const student = studentById.get(entry.studentId);
    return `${student?.name ?? ""} ${student?.directoryId ?? ""}`.toLowerCase().includes(query.toLowerCase());
  });
  const submittedCount = rows.filter((entry) => entry.submitted).length;

  if (!subject || !detail) {
    return (
      <div className={styles.page}>
        <PageHeader backTo="/teacher/subjects" title="Assignment unavailable" subtitle="This assignment could not be found for your account." />
        <EmptyState icon={Search} title="Assignment not found" message="Choose a subject and assignment from your subjects." />
      </div>
    );
  }

  const isPastDue = new Date(detail.dueAt).getTime() <= Date.now();

  const extendDeadline = async () => {
    if (!activeAccount) return;
    const dueAt = new Date(dueAtInput);
    if (Number.isNaN(dueAt.getTime())) {
      setNotice("Enter a valid new deadline.");
      return;
    }
    setExtending(true);
    setNotice(null);
    try {
      await request(activeAccount.user.id, `/assignments/${assignmentId}/due-date`, { method: "PATCH", body: { dueAt: dueAt.toISOString() } });
      setNotice("Deadline updated.");
      await reload();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not extend the deadline.");
    } finally {
      setExtending(false);
    }
  };

  const downloadAttachment = async () => {
    if (!activeAccount || !detail.attachmentFileId) return;
    try {
      const data = await request<{ url: string; file: { originalName: string } }>(activeAccount.user.id, `/files/${detail.attachmentFileId}/download`);
      window.open(data.url, "_blank", "noopener,noreferrer");
      setNotice(`Downloading ${data.file.originalName}...`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not download attachment.");
    }
  };

  const deleteAttachment = async () => {
    if (!activeAccount || !detail.attachmentFileId) return;
    if (!window.confirm(`Delete "${detail.attachmentName}" from this assignment?`)) return;
    try {
      await request(activeAccount.user.id, `/files/${detail.attachmentFileId}`, { method: "DELETE" });
      setNotice("Attachment deleted.");
      await reload();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not delete attachment.");
    }
  };

  const openSubmission = (studentId: string) => {
    navigate(`/teacher/submission/${subject.id}/${assignmentId}/${studentId}`);
  };

  return (
    <div className={styles.page}>
      <PageHeader
        backTo={`/teacher/subject/${subject.id}/content`}
        title={detail.title}
        subtitle={`${subject.displayName} • ${submittedCount}/${rows.length} submitted`}
      />

      {notice ? <Notice>{notice}</Notice> : null}
      <DueCountdown dueAt={detail.dueAt} />

      <Card className={styles.manageCard}>
        <div className={styles.manageCopy}>
          <p className={styles.manageTitle}>Assignment attachment</p>
          <p className={styles.manageMeta}>{detail.attachmentFileId ? detail.attachmentName : "No document attached."}</p>
        </div>
        <div className={styles.manageActions}>
          {detail.attachmentFileId ? <Button label="Download" icon={Download} size="sm" variant="secondary" onClick={() => void downloadAttachment()} /> : null}
          {detail.attachmentFileId ? <Button label="Delete file" icon={Trash2} size="sm" variant="ghost" onClick={() => void deleteAttachment()} /> : null}
        </div>
      </Card>

      {isPastDue ? (
        <Card className={styles.manageCard}>
          <div className={styles.manageCopy}>
            <p className={styles.manageTitle}>Extend deadline</p>
            <p className={styles.manageMeta}>This assignment is past due. Pick a new deadline for the class.</p>
          </div>
          <div className={styles.manageActions}>
            <input className={styles.dateInput} type="datetime-local" value={dueAtInput} onChange={(e) => setDueAtInput(e.target.value)} aria-label="New deadline" />
            <Button label={extending ? "Saving…" : "Extend deadline"} size="sm" disabled={extending} onClick={() => void extendDeadline()} />
          </div>
        </Card>
      ) : null}

      <SearchField value={query} onChange={setQuery} placeholder="Search students..." className={styles.search} />

      {filtered.length ? (
        <div className={styles.list}>
          {filtered.map((entry) => {
            const student = studentById.get(entry.studentId);
            const name = student?.name ?? "Student";
            const initials = student?.initials ?? "S";
            return (
              <Card key={entry.studentId} className={styles.card}>
                <Avatar initials={initials} />
                <div className={styles.copy}>
                  <h2 className={styles.name}>{name}</h2>
                  <p className={styles.meta}>{entry.submittedLabel}</p>
                </div>
                {entry.submitted ? (
                  <Button label="View" size="sm" variant="secondary" onClick={() => openSubmission(entry.studentId)} />
                ) : (
                  <button type="button" className={styles.pending} onClick={() => openSubmission(entry.studentId)}>Pending</button>
                )}
              </Card>
            );
          })}
        </div>
      ) : (
        <EmptyState icon={Search} title="No students found" message="Try a different name or directory ID." />
      )}
    </div>
  );
}

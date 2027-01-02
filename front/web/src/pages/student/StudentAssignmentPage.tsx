import { useState } from "react";
import { useParams } from "react-router-dom";
import { Download, FileText } from "lucide-react";
import { DueCountdown } from "../../components/DueCountdown";
import { useAuth } from "../../context/AuthContext";
import {
  useWorkspace,
  useWorkspaceSnapshot,
} from "../../context/WorkspaceContext";
import {
  Badge,
  Button,
  Card,
  FileDropzone,
  EmptyState,
  Notice,
  PageHeader,
} from "../../components/ui";
import { subjectTones } from "../../components/subjectVisuals";
import styles from "./StudentAssignmentPage.module.css";

export default function StudentAssignmentPage() {
  const params = useParams<{
    subjectId: string;
    assignmentId: string;
  }>();
  const snapshot = useWorkspaceSnapshot();
  const { activeAccount, request } = useAuth();
  const { reload } = useWorkspace();
  const assignmentId = params.assignmentId ?? "";
  const detail = snapshot.assignmentDetails[assignmentId];
  const assignment = snapshot.allAssignments.find(
    (item) => item.id === assignmentId,
  );
  const subject = detail
    ? snapshot.subjects.find((item) => item.id === detail.subjectId)
    : undefined;
  const existingSubmission = (snapshot.submissionRoster[assignmentId] ?? []).find(
    (entry) => entry.studentId === snapshot.account.id,
  );
  const initiallySubmitted = assignment?.status === "submitted";

  const [submitted, setSubmitted] = useState(initiallySubmitted);
  const [selectedFile, setSelectedFile] = useState<string | null>(
    initiallySubmitted ? (existingSubmission?.fileName ?? null) : null,
  );
  const [notice, setNotice] = useState<{
    text: string;
    tone: "success" | "neutral";
  } | null>(null);
  const [saving, setSaving] = useState(false);

  if (!detail || !subject || !activeAccount) {
    return (
      <div className={styles.page}>
        <PageHeader
          backTo="/student/agenda"
          title="Assignment unavailable"
          subtitle="This assignment could not be found."
        />
        <EmptyState
          icon={FileText}
          title="Assignment not found"
          message="It may have been removed or is not available for your account."
        />
      </div>
    );
  }

  const locked = subject.status === "locked";
  const tone = subjectTones[subject.color];
  const defaultFileName = `${detail.title.replace(/\s+/g, "_")}_${snapshot.account.fullName.replace(/\s+/g, "_")}.pdf`;

  const statusLabel =
    assignment?.status === "submitted"
      ? "Submitted"
      : assignment?.status === "past-due"
        ? "Past Due"
        : detail.statusLabel || "Pending";
  const statusTone =
    assignment?.status === "submitted"
      ? "success"
      : assignment?.status === "past-due"
        ? "danger"
        : "warning";

  const browseFile = () => {
    if (locked) {
      setNotice({
        text: "This subject is locked. File uploads are disabled.",
        tone: "neutral",
      });
      return;
    }
    setSelectedFile(selectedFile ?? defaultFileName);
    setNotice(null);
  };

  const submit = async () => {
    if (locked) {
      setNotice({
        text: "This subject is locked. Submissions are disabled.",
        tone: "neutral",
      });
      return;
    }
    if (!selectedFile) {
      setNotice({
        text: "Browse a PDF solution before submitting the assignment.",
        tone: "neutral",
      });
      return;
    }
    setSaving(true);
    setNotice(null);
    try {
      const registered = await request<{ file: { id: string } }>(
        activeAccount.user.id,
        "/files",
        {
          method: "POST",
          body: {
            objectPath: `submissions/${activeAccount.user.id}/${Date.now()}-${selectedFile.replace(/[^a-zA-Z0-9._-]/g, "_")}`,
            originalName: selectedFile,
            mimeType: selectedFile.toLowerCase().endsWith(".pdf")
              ? "application/pdf"
              : "application/octet-stream",
            sizeBytes: 1024 * 1024,
            purpose: "submission",
          },
        },
      );
      await request(activeAccount.user.id, `/assignments/${assignmentId}/submit`, {
        method: "POST",
        body: { fileId: registered.file.id },
      });
      setSubmitted(true);
      setNotice({
        text: submitted
          ? `Submission updated for "${detail.title}".`
          : `"${detail.title}" submitted successfully.`,
        tone: "success",
      });
      await reload();
    } catch (error) {
      setNotice({
        text:
          error instanceof Error
            ? error.message
            : "Could not submit the assignment.",
        tone: "neutral",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={styles.page}>
      <PageHeader
        backTo={`/student/subjects/${subject.id}/assignments`}
        title={detail.title}
        titleAccessory={<Badge label={statusLabel} tone={statusTone} />}
        subtitle={`${detail.subjectLine} • ${detail.dueLine}`}
      />

      <DueCountdown dueAt={detail.dueAt} />

      {locked ? (
        <Notice tone="neutral">
          {subject.displayName} is currently locked by your teacher. Downloads
          and submissions are disabled.
        </Notice>
      ) : null}
      {notice ? <Notice tone={notice.tone}>{notice.text}</Notice> : null}

      <div className={styles.columns}>
        <Card className={styles.panel}>
          <h2 className={styles.panelTitle}>Instructions</h2>
          <p className={styles.instructions}>{detail.instructions}</p>

          <div className={styles.attachmentCard}>
            <span
              className={styles.attachmentIcon}
              style={{ backgroundColor: tone.bg, color: tone.fg }}
            >
              <FileText size={20} strokeWidth={2} />
            </span>
            <div className={styles.attachmentCopy}>
              <p className={styles.attachmentName}>
                {detail.attachmentFileId ? detail.attachmentName : "No attachment uploaded"}
              </p>
              <p className={styles.attachmentMeta}>
                {detail.attachmentFileId
                  ? `${detail.attachmentSize} • ${detail.attachmentOwner}`
                  : "Your teacher did not attach a file to this assignment."}
              </p>
            </div>
            {detail.attachmentFileId ? (
              <Button
                label="Download"
                icon={Download}
                size="sm"
                variant="secondary"
                disabled={locked}
                onClick={async () => {
                  if (!activeAccount) return;
                  try {
                    const data = await request<{ url: string; file: { originalName: string } }>(activeAccount.user.id, `/files/${detail.attachmentFileId}/download`);
                    window.open(data.url, "_blank", "noopener,noreferrer");
                  } catch (error) {
                    setNotice({ text: error instanceof Error ? error.message : "Could not download attachment.", tone: "neutral" });
                  }
                }}
              />
            ) : null}
          </div>
        </Card>

        <Card className={styles.panel}>
          <div className={styles.submissionHeader}>
            <h2 className={styles.panelTitle}>Your Submission</h2>
            {submitted ? <Badge label="Submitted" tone="success" /> : null}
          </div>
          <FileDropzone
            title="Drop your PDF solution here"
            hint="PDF or scanned images up to 25 MB"
            fileName={selectedFile}
            onBrowse={browseFile}
          />
          <Button
            label={
              saving
                ? "Submitting…"
                : submitted
                  ? "Update Submission"
                  : "Submit Assignment"
            }
            size="lg"
            fullWidth
            disabled={locked || saving}
            onClick={() => void submit()}
          />
          {submitted ? (
            <p className={styles.submissionNote}>
              You can replace your uploaded file until the teacher closes
              submissions.
            </p>
          ) : null}
        </Card>
      </div>
    </div>
  );
}

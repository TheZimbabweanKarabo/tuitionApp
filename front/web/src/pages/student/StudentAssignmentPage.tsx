import { useState } from "react";
import { useParams } from "react-router-dom";
import { Download, FileText } from "lucide-react";
import {
  currentStudent,
  getAssignment,
  getAssignmentDetail,
  getSubject,
  getSubmissions,
} from "@tuition/shared";
import {
  Badge,
  Button,
  Card,
  FileDropzone,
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
  const assignmentId = params.assignmentId ?? "worksheet-4";
  const detail = getAssignmentDetail(assignmentId);
  const assignment = getAssignment(assignmentId);
  const subject = getSubject(detail.subjectId);
  const locked = subject.status === "locked";
  const tone = subjectTones[subject.color];

  const initiallySubmitted = assignment?.status === "submitted";
  const existingSubmission = getSubmissions(assignmentId).find(
    (entry) => entry.studentId === currentStudent.id,
  );
  const defaultFileName = `${detail.title.replace(/\s+/g, "_")}_${currentStudent.name.replace(/\s+/g, "_")}.pdf`;

  const [submitted, setSubmitted] = useState(initiallySubmitted);
  const [selectedFile, setSelectedFile] = useState<string | null>(
    initiallySubmitted ? (existingSubmission?.fileName ?? defaultFileName) : null,
  );
  const [notice, setNotice] = useState<{
    text: string;
    tone: "success" | "neutral";
  } | null>(null);

  const statusLabel =
    assignment?.status === "submitted"
      ? "Submitted"
      : assignment?.status === "past-due"
        ? "Past Due"
        : (detail.statusLabel || "Pending");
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
    setSelectedFile(defaultFileName);
    setNotice(null);
  };

  const submit = () => {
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
    if (submitted) {
      setNotice({
        text: `Submission updated for "${detail.title}".`,
        tone: "success",
      });
      return;
    }
    setSubmitted(true);
    setNotice({
      text: `"${detail.title}" submitted successfully.`,
      tone: "success",
    });
  };

  return (
    <div className={styles.page}>
      <PageHeader
        backTo={`/student/subjects/${subject.id}/assignments`}
        title={detail.title}
        titleAccessory={<Badge label={statusLabel} tone={statusTone} />}
        subtitle={`${detail.subjectLine} • ${detail.dueLine}`}
      />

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
              <p className={styles.attachmentName}>{detail.attachmentName}</p>
              <p className={styles.attachmentMeta}>
                {detail.attachmentSize} • {detail.attachmentOwner}
              </p>
            </div>
            <Button
              label="Download"
              icon={Download}
              size="sm"
              variant="secondary"
              disabled={locked}
              onClick={() =>
                setNotice({
                  text: `Downloading ${detail.attachmentName} (${detail.attachmentSize})...`,
                  tone: "success",
                })
              }
            />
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
            label={submitted ? "Update Submission" : "Submit Assignment"}
            size="lg"
            fullWidth
            disabled={locked}
            onClick={submit}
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

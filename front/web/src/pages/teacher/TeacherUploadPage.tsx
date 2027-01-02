import { useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ClipboardList, FileText, Megaphone } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { SubjectInstance } from "@tuition/shared";
import { useAuth } from "../../context/AuthContext";
import {
  useWorkspace,
  useWorkspaceSnapshot,
} from "../../context/WorkspaceContext";
import {
  Button,
  Card,
  EmptyState,
  Field,
  FileDropzone,
  Notice,
  PageHeader,
  SubjectSelect,
  Toggle,
} from "../../components/ui";
import styles from "./TeacherUploadPage.module.css";

type UploadMode = "notes" | "assignment" | "announcement";

const modes: Array<{ key: UploadMode; label: string; icon: LucideIcon }> = [
  { key: "notes", label: "Notes", icon: FileText },
  { key: "assignment", label: "Assignment", icon: ClipboardList },
  { key: "announcement", label: "Announcement", icon: Megaphone },
];

function parseMode(value: string | undefined): UploadMode {
  if (value === "assignment" || value === "announcement") return value;
  return "notes";
}

function defaultDueDate(): string {
  const date = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function toIsoDate(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const ymd = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (ymd) {
    const date = new Date(Number(ymd[1]), Number(ymd[2]) - 1, Number(ymd[3]), 23, 59, 0, 0);
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
  }
  const us = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (us) {
    const date = new Date(Number(us[3]), Number(us[1]) - 1, Number(us[2]), 23, 59, 0, 0);
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
  }
  const date = new Date(trimmed);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export default function TeacherUploadPage() {
  const params = useParams<{ subjectId: string; mode?: string }>();
  const snapshot = useWorkspaceSnapshot();
  const subject = snapshot.subjects.find(
    (item) => item.id === params.subjectId,
  );
  const mode = parseMode(params.mode);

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
          message="Choose a subject from your assigned subjects."
        />
      </div>
    );
  }

  return (
    <TeacherUploadForm
      key={`${subject.id}:${mode}`}
      subject={subject}
      mode={mode}
      subjects={snapshot.subjects}
    />
  );
}

function TeacherUploadForm({
  subject,
  mode,
  subjects,
}: {
  subject: SubjectInstance;
  mode: UploadMode;
  subjects: SubjectInstance[];
}) {
  const navigate = useNavigate();
  const { activeAccount, request } = useAuth();
  const { reload } = useWorkspace();
  const backTo = mode === "announcement" ? `/teacher/subject/${subject.id}/announcements` : `/teacher/subject/${subject.id}/content`;
  const subjectOptions = subjects.map((option) => ({
    id: option.id,
    label: option.displayName,
    icon: option.icon,
    color: option.color,
  }));

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState(defaultDueDate);
  const [points, setPoints] = useState("100");
  const [headline, setHeadline] = useState("");
  const [message, setMessage] = useState("");
  const [notify, setNotify] = useState(true);
  const [attachment, setAttachment] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{
    text: string;
    tone: "success" | "neutral";
  } | null>(null);

  const heading =
    mode === "notes"
      ? "Upload Content"
      : mode === "assignment"
        ? "Upload Assignment"
        : "Post Announcement";

  const submitLabel =
    mode === "notes"
      ? "Publish Notes"
      : mode === "assignment"
        ? "Post Assignment"
        : "Post Announcement";

  const uploadFile = async (
    file: File,
    purpose: "material" | "assignment_attachment",
  ) => {
    if (!activeAccount) throw new Error("Please sign in again.");
    const signed = await request<{ bucket: string; objectPath: string; token: string; signedUrl: string }>(
      activeAccount.user.id,
      "/files/upload-url",
      {
        method: "POST",
        body: { fileName: file.name, mimeType: file.type || "application/octet-stream", sizeBytes: file.size, purpose },
      },
    );
    const uploadResponse = await fetch(signed.signedUrl, {
      method: "PUT",
      headers: { "content-type": file.type || "application/octet-stream" },
      body: file,
    });
    if (!uploadResponse.ok) {
      throw new Error("Could not upload the file to storage.");
    }
    const data = await request<{ file: { id: string } }>(
      activeAccount.user.id,
      "/files",
      {
        method: "POST",
        body: {
          bucket: signed.bucket,
          objectPath: signed.objectPath,
          originalName: file.name,
          mimeType: file.type || "application/octet-stream",
          sizeBytes: file.size,
          purpose,
        },
      },
    );
    return data.file.id;
  };

  const submit = async () => {
    if (!activeAccount || saving) return;
    const userId = activeAccount.user.id;

    if (mode === "notes") {
      if (!title.trim()) {
        setNotice({
          text: "Add a title before publishing notes.",
          tone: "neutral",
        });
        return;
      }
      setSaving(true);
      setNotice(null);
      try {
        const fileId = attachment ? await uploadFile(attachment, "material") : null;
        await request(userId, `/instances/${subject.id}/materials`, {
          method: "POST",
          body: {
            type: "note",
            title: title.trim(),
            body: description.trim() || null,
            fileId,
          },
        });
        await reload();
        setTitle("");
        setDescription("");
        setAttachment(null);
        setNotice({
          text: `Notes published to ${subject.displayName}.`,
          tone: "success",
        });
      } catch (error) {
        setNotice({
          text:
            error instanceof Error
              ? error.message
              : "Could not publish notes.",
          tone: "neutral",
        });
      } finally {
        setSaving(false);
      }
      return;
    }

    if (mode === "assignment") {
      if (!title.trim()) {
        setNotice({
          text: "Add an assignment title first.",
          tone: "neutral",
        });
        return;
      }
      const maxScore = Number(points);
      if (!Number.isInteger(maxScore) || maxScore <= 0) {
        setNotice({
          text: "Total points must be a positive whole number.",
          tone: "neutral",
        });
        return;
      }
      const dueAt = toIsoDate(dueDate);
      if (!dueAt) {
        setNotice({
          text: "Select a valid due date.",
          tone: "neutral",
        });
        return;
      }
      setSaving(true);
      setNotice(null);
      try {
        const attachmentFileId = attachment ? await uploadFile(attachment, "assignment_attachment") : null;
        await request(userId, `/instances/${subject.id}/assessments`, {
          method: "POST",
          body: {
            type: "assignment",
            title: title.trim(),
            maxScore,
            instructions: description.trim() || null,
            dueAt,
            attachmentFileId,
          },
        });
        await reload();
        setTitle("");
        setDescription("");
        setPoints("100");
        setAttachment(null);
        setNotice({
          text: `"${title.trim()}" posted for ${new Date(dueAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}.`,
          tone: "success",
        });
      } catch (error) {
        setNotice({
          text:
            error instanceof Error
              ? error.message
              : "Could not post assignment.",
          tone: "neutral",
        });
      } finally {
        setSaving(false);
      }
      return;
    }

    if (!headline.trim() || !message.trim()) {
      setNotice({
        text: "Add a headline and message to post.",
        tone: "neutral",
      });
      return;
    }
    setSaving(true);
    setNotice(null);
    try {
      await request(userId, `/instances/${subject.id}/announcements`, {
        method: "POST",
        body: {
          title: headline.trim(),
          body: message.trim(),
          audience: "all",
        },
      });
      await reload();
      setHeadline("");
      setMessage("");
      setNotice({
        text: notify
          ? `Announcement posted. All ${subject.studentsCount} students notified.`
          : "Announcement posted to the subject stream.",
        tone: "success",
      });
    } catch (error) {
      setNotice({
        text:
          error instanceof Error
            ? error.message
            : "Could not post announcement.",
        tone: "neutral",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={styles.page}>
      <PageHeader
        backTo={backTo}
        title={heading}
        subtitle={`${subject.displayName} • ${subject.term}`}
        tools={
          <SubjectSelect
            options={subjectOptions}
            value={subject.id}
            onChange={(subjectId) =>
              navigate(`/teacher/upload/${subjectId}/${mode}`)
            }
          />
        }
      />

      <div className={styles.modeTabs}>
        {modes.map((item) => {
          const Icon = item.icon;
          const active = item.key === mode;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => navigate(`/teacher/upload/${subject.id}/${item.key}`)}
              className={`${styles.modeTab} ${active ? styles.modeTabActive : ""}`}
            >
              <Icon size={15} strokeWidth={2.1} />
              {item.label}
            </button>
          );
        })}
      </div>

      {notice ? <Notice tone={notice.tone}>{notice.text}</Notice> : null}

      <Card className={styles.formCard}>
        {mode === "notes" ? (
          <>
            <Field
              label="Title"
              value={title}
              onChange={setTitle}
              placeholder="e.g., Chapter 5: Series & Sequences Notes"
            />
            <Field
              label="Description / Instructions"
              value={description}
              onChange={setDescription}
              placeholder="Add study notes summary, instructions, or announcement details..."
              textarea
            />
            <div className={styles.fieldGroup}>
              <span className={styles.fieldLabel}>Attachment</span>
              <FileDropzone
                title="Drop PDF or document here"
                hint="PDF, DOCX, or slides up to 25 MB"
                fileName={attachment?.name ?? null}
                accept=".pdf,.doc,.docx,.ppt,.pptx,.png,.jpg,.jpeg,.webp,.zip"
                inputRef={fileInputRef}
                onBrowse={() => fileInputRef.current?.click()}
                onFileChange={(file) => setAttachment(file)}
              />
            </div>
          </>
        ) : null}

        {mode === "assignment" ? (
          <>
            <Field
              label="Assignment Title"
              value={title}
              onChange={setTitle}
              placeholder="e.g., Problem Set 6: Series & Sequences"
            />
            <Field
              label="Instructions"
              value={description}
              onChange={setDescription}
              placeholder="Outline submission guidelines, problem numbers, and grading criteria..."
              textarea
            />
            <div className={styles.fieldRow}>
              <Field
                label="Due Date"
                value={dueDate}
                onChange={setDueDate}
                type="date"
                helper="Select the due date (due at 23:59)."
              />
              <Field
                label="Total Points"
                value={points}
                onChange={setPoints}
                placeholder="100"
              />
            </div>
            <div className={styles.fieldGroup}>
              <span className={styles.fieldLabel}>Attachment</span>
              <FileDropzone
                title="Drop worksheet or PDF here"
                hint="PDF, DOCX, or ZIP up to 25 MB"
                fileName={attachment?.name ?? null}
                accept=".pdf,.doc,.docx,.ppt,.pptx,.png,.jpg,.jpeg,.webp,.zip"
                inputRef={fileInputRef}
                onBrowse={() => fileInputRef.current?.click()}
                onFileChange={(file) => setAttachment(file)}
              />
            </div>
          </>
        ) : null}

        {mode === "announcement" ? (
          <>
            <Field
              label="Headline"
              value={headline}
              onChange={setHeadline}
              placeholder="e.g., Extra Review Session This Friday"
            />
            <Field
              label="Message"
              value={message}
              onChange={setMessage}
              placeholder={`Write an update for all ${subject.studentsCount} enrolled students in ${subject.displayName}...`}
              textarea
              rows={5}
            />
            <Toggle
              checked={notify}
              onChange={setNotify}
              icon={Megaphone}
              label="Notify Students Immediately"
              description={`Send push alert to all ${subject.studentsCount} students`}
            />
          </>
        ) : null}

        <div className={styles.actions}>
          <Button
            label="Cancel"
            variant="secondary"
            onClick={() => navigate(backTo)}
          />
          <Button
            label={saving ? "Saving…" : submitLabel}
            disabled={saving}
            onClick={() => void submit()}
          />
        </div>
      </Card>
    </div>
  );
}

import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ClipboardList, FileText, Megaphone } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import {
  getSubject,
  teacherAssignedSubjectIds,
  type SubjectInstance,
} from "@tuition/shared";
import {
  Button,
  Card,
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

export default function TeacherUploadPage() {
  const params = useParams<{ subjectId: string; mode?: string }>();
  const subject = getSubject(params.subjectId ?? "math-a");
  const mode = parseMode(params.mode);
  return (
    <TeacherUploadForm
      key={`${subject.id}:${mode}`}
      subject={subject}
      mode={mode}
    />
  );
}

function TeacherUploadForm({
  subject,
  mode,
}: {
  subject: SubjectInstance;
  mode: UploadMode;
}) {
  const navigate = useNavigate();
  const backTo = `/teacher/subject/${subject.id}/content`;
  const subjectOptions = teacherAssignedSubjectIds.map((subjectId) => {
    const option = getSubject(subjectId);
    return {
      id: option.id,
      label: option.displayName,
      icon: option.icon,
      color: option.color,
    };
  });

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("12/22/2026");
  const [points, setPoints] = useState("100");
  const [headline, setHeadline] = useState("");
  const [message, setMessage] = useState("");
  const [notify, setNotify] = useState(true);
  const [attachment, setAttachment] = useState<string | null>(null);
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

  const defaultAttachment =
    mode === "notes"
      ? "Chapter_5_Series_Notes.pdf"
      : "Problem_Set_6_Series.pdf";

  const submit = () => {
    if (mode === "notes") {
      if (!title.trim()) {
        setNotice({ text: "Add a title before publishing notes.", tone: "neutral" });
        return;
      }
      setNotice({
        text: `Notes published to ${subject.displayName}.`,
        tone: "success",
      });
    } else if (mode === "assignment") {
      if (!title.trim()) {
        setNotice({ text: "Add an assignment title first.", tone: "neutral" });
        return;
      }
      setNotice({
        text: `"${title.trim()}" posted with a due date of ${dueDate || "Dec 22"}.`,
        tone: "success",
      });
    } else if (!headline.trim() || !message.trim()) {
      setNotice({ text: "Add a headline and message to post.", tone: "neutral" });
    } else {
      setNotice({
        text: notify
          ? `Announcement posted. All ${subject.studentsCount} students notified.`
          : "Announcement posted to the subject stream.",
        tone: "success",
      });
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
                fileName={attachment}
                onBrowse={() => setAttachment(defaultAttachment)}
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
                placeholder="MM/DD/YYYY"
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
                fileName={attachment}
                onBrowse={() => setAttachment(defaultAttachment)}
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
          <Button label={submitLabel} onClick={submit} />
        </div>
      </Card>
    </div>
  );
}

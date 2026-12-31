import { useState } from "react";
import { useParams } from "react-router-dom";
import { Download, FileText } from "lucide-react";
import { DueCountdown } from "../../components/DueCountdown";
import { useAuth } from "../../context/AuthContext";
import { useWorkspaceSnapshot } from "../../context/WorkspaceContext";
import {
  Button,
  Card,
  EmptyState,
  Notice,
  PageHeader,
  SectionHeading,
} from "../../components/ui";
import styles from "./TeacherSubmissionPage.module.css";

const algebraPreview = [
  {
    prompt: "1. Solve for x: 3x + 7 = 22",
    answer: "3x = 22 - 7 = 15 → x = 5",
  },
  {
    prompt: "2. Factor completely: x² - 9",
    answer: "x² - 3² = (x - 3)(x + 3)",
  },
  {
    prompt: "3. Find the vertex of y = (x - 2)² + 4",
    answer: "Vertex = (2, 4), opens upward",
  },
];

const calculusPreview = [
  {
    prompt: "1. Evaluate ∫ x·cos(x) dx",
    answer: "x·sin(x) + cos(x) + C",
  },
  {
    prompt: "2. Evaluate ∫ x²·e^x dx",
    answer: "e^x(x² - 2x + 2) + C",
  },
  {
    prompt: "3. Evaluate ∫ sin³(x) dx",
    answer: "-cos(x) + cos³(x)/3 + C",
  },
];

export default function TeacherSubmissionPage() {
  const params = useParams<{
    subjectId: string;
    assignmentId: string;
    studentId: string;
  }>();
  const snapshot = useWorkspaceSnapshot();
  const { activeAccount, request } = useAuth();
  const [notice, setNotice] = useState<string | null>(null);

  const subject = snapshot.subjects.find(
    (item) => item.id === params.subjectId,
  );
  const assignmentId = params.assignmentId ?? "";
  const studentId = params.studentId ?? "";
  const detail = snapshot.assignmentDetails[assignmentId];
  const roster = subject
    ? ((snapshot.studentRosterBySubject ?? {})[subject.id] ?? [])
    : [];
  const student = roster.find((item) => item.id === studentId);
  const entry = (snapshot.submissionRoster[assignmentId] ?? []).find(
    (item) => item.studentId === studentId,
  );

  if (!subject || !detail || !student) {
    return (
      <div className={styles.page}>
        <PageHeader
          backTo="/teacher/subjects"
          title="Submission unavailable"
          subtitle="This submission could not be found for your account."
        />
        <EmptyState
          icon={FileText}
          title="Submission not found"
          message="Return to the assignment and choose another student."
        />
      </div>
    );
  }

  const hasSubmission = Boolean(entry?.submitted && entry.fileName);
  const isCalculus =
    /calc|integ|series|derivative/i.test(detail.title) ||
    /calc|integ/i.test(subject.name);
  const preview = isCalculus ? calculusPreview : algebraPreview;
  const submittedMeta = entry?.submittedLabel
    .replace(/^Submitted\s*/, "")
    .replace(" • ", ", ");

  return (
    <div className={styles.page}>
      <PageHeader
        backTo={`/teacher/submissions/${subject.id}/${assignmentId}`}
        title={student.name}
        subtitle={`${detail.title}${submittedMeta ? ` • ${submittedMeta}` : ""}`}
      />

      <DueCountdown dueAt={detail.dueAt} />

      {notice ? <Notice>{notice}</Notice> : null}

      {hasSubmission && entry ? (
        <>
          <Card className={styles.fileCard}>
            <span className={styles.fileIcon}>
              <FileText size={24} strokeWidth={2} />
            </span>
            <div className={styles.fileCopy}>
              <h2 className={styles.fileName}>{entry.fileName}</h2>
              <p className={styles.fileMeta}>
                {entry.fileSize} • {entry.filePages} pages
              </p>
            </div>
            <Button
              label="Download File"
              icon={Download}
              variant="secondary"
              size="sm"
              onClick={async () => {
                if (!activeAccount || !entry.fileId) {
                  setNotice("This submission file is not available for download.");
                  return;
                }
                try {
                  const data = await request<{ url: string; file: { originalName: string } }>(activeAccount.user.id, `/files/${entry.fileId}/download`);
                  window.open(data.url, "_blank", "noopener,noreferrer");
                } catch (error) {
                  setNotice(error instanceof Error ? error.message : "Could not download submission.");
                }
              }}
            />
          </Card>

          <SectionHeading
            title="Submission Preview"
            meta={`Page 1 of ${entry.filePages ?? 1}`}
          />

          <Card tone="paper" className={styles.previewCard}>
            <h2 className={styles.previewTitle}>{detail.title}</h2>
            <p className={styles.previewStudent}>
              Student: {student.name} (#{student.directoryId})
            </p>
            <div className={styles.previewBody}>
              {preview.map((item) => (
                <div key={item.prompt} className={styles.previewItem}>
                  <p className={styles.previewPrompt}>{item.prompt}</p>
                  <p className={styles.previewAnswer}>{item.answer}</p>
                </div>
              ))}
            </div>
          </Card>
        </>
      ) : (
        <EmptyState
          icon={FileText}
          title="No submission yet"
          message={`${student.name} has not uploaded a file for ${detail.title}.`}
        />
      )}
    </div>
  );
}

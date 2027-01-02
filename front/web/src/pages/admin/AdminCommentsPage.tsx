import { useEffect, useMemo, useState } from "react";
import { MessageSquare } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useWorkspaceSnapshot } from "../../context/WorkspaceContext";
import { Card, EmptyState, Notice, PageHeader } from "../../components/ui";
import styles from "./AdminCommentsPage.module.css";

type CommentRow = {
  enrollmentId: string;
  comment: string;
  updatedAt: string | null;
  student: { id: string; name: string; directoryId: string };
  author: { id: string; name: string; role: "admin" | "teacher" | "student" } | null;
  subject: { id: string; name: string; batchLabel: string; displayName: string };
};

function formatUpdated(value: string | null) {
  if (!value) return "No date";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "No date";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export default function AdminCommentsPage() {
  const snapshot = useWorkspaceSnapshot();
  const { activeAccount, request } = useAuth();
  const [items, setItems] = useState<CommentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [studentQuery, setStudentQuery] = useState("");
  const [authorQuery, setAuthorQuery] = useState("");
  const [subjectQuery, setSubjectQuery] = useState("");

  useEffect(() => {
    if (!activeAccount) return;
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await request<{ items: CommentRow[] }>(activeAccount.user.id, "/admin/comments");
        if (!cancelled) setItems((data.items ?? []).filter((item) => item.comment?.trim()));
      } catch (err) {
        // Fallback for environments where the admin comments endpoint is not deployed yet.
        const fallback: CommentRow[] = [];
        for (const subject of snapshot.subjects) {
          const rows = (snapshot.subjectCommentsBySubject ?? {})[subject.id] ?? [];
          for (const row of rows) {
            if (!row.comment?.trim()) continue;
            fallback.push({
              enrollmentId: row.enrollmentId,
              comment: row.comment,
              updatedAt: row.updatedAt ?? null,
              student: { id: row.studentId, name: row.studentName, directoryId: row.directoryId },
              author: row.authorName ? { id: "", name: row.authorName, role: "teacher" } : null,
              subject: { id: subject.id, name: subject.name, batchLabel: subject.batch, displayName: subject.displayName },
            });
          }
        }
        if (!cancelled) {
          setItems(fallback);
          if (fallback.length === 0) {
            setError(err instanceof Error ? err.message : "Could not load comments.");
          }
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [activeAccount, request, snapshot.subjectCommentsBySubject, snapshot.subjects]);

  const filtered = useMemo(() => {
    const studentNeedle = studentQuery.trim().toLowerCase();
    const authorNeedle = authorQuery.trim().toLowerCase();
    const subjectNeedle = subjectQuery.trim().toLowerCase();
    return items.filter((item) => {
      const studentHay = `${item.student.name} ${item.student.directoryId}`.toLowerCase();
      const authorHay = `${item.author?.name ?? ""} ${item.author?.role ?? ""}`.toLowerCase();
      const subjectHay = `${item.subject.displayName} ${item.subject.name} ${item.subject.batchLabel}`.toLowerCase();
      if (studentNeedle && !studentHay.includes(studentNeedle)) return false;
      if (authorNeedle && !authorHay.includes(authorNeedle)) return false;
      if (subjectNeedle && !subjectHay.includes(subjectNeedle)) return false;
      return true;
    });
  }, [items, studentQuery, authorQuery, subjectQuery]);

  return (
    <div className={styles.page}>
      <PageHeader
        title="Student comments"
        subtitle="Current subject comments from teachers and admins. Type to filter by student, commenter, or subject."
      />

      {error ? <Notice tone="neutral">{error}</Notice> : null}

      <Card className={styles.filtersCard}>
        <div className={styles.filters}>
          <label className={styles.field}>
            <span className={styles.label}>Receiving student</span>
            <input
              className={styles.input}
              value={studentQuery}
              onChange={(e) => setStudentQuery(e.target.value)}
              placeholder="Type student name or ID..."
            />
          </label>
          <label className={styles.field}>
            <span className={styles.label}>Commenting teacher</span>
            <input
              className={styles.input}
              value={authorQuery}
              onChange={(e) => setAuthorQuery(e.target.value)}
              placeholder="Type teacher name..."
            />
          </label>
          <label className={styles.field}>
            <span className={styles.label}>Subject instance</span>
            <input
              className={styles.input}
              value={subjectQuery}
              onChange={(e) => setSubjectQuery(e.target.value)}
              placeholder="Type subject or batch..."
            />
          </label>
        </div>
        <p className={styles.count}>{loading ? "Loading comments…" : `${filtered.length} comment${filtered.length === 1 ? "" : "s"}`}</p>
      </Card>

      {!loading && filtered.length === 0 ? (
        <EmptyState icon={MessageSquare} title="No comments found" message="No current comments match the selected filters." />
      ) : null}

      <div className={styles.list}>
        {filtered.map((item) => (
          <Card key={item.enrollmentId} className={styles.commentCard}>
            <div className={styles.topRow}>
              <div>
                <p className={styles.studentName}>{item.student.name}</p>
                <p className={styles.meta}>ID #{item.student.directoryId}</p>
              </div>
              <p className={styles.date}>{formatUpdated(item.updatedAt)}</p>
            </div>
            <p className={styles.commentText}>{item.comment}</p>
            <div className={styles.footer}>
              <span className={styles.tag}>{item.subject.displayName}</span>
              <span className={styles.meta}>{item.author ? `By ${item.author.name}${item.author.role === "admin" ? " (Admin)" : ""}` : "Author unavailable"}</span>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

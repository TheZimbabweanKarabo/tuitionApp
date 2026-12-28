import { useState } from "react";
import {
  CheckCheck,
  CheckCircle2,
  Circle,
  Plus,
  Search,
  X,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import {
  useWorkspace,
  useWorkspaceSnapshot,
} from "../../context/WorkspaceContext";
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Notice,
  PageHeader,
  SearchField,
} from "../../components/ui";
import styles from "./AdminCreateInstancePage.module.css";

const presetTags = [
  "groupA",
  "groupB",
  "form1",
  "form2",
  "honors",
  "lab",
];

function catalogCode(name: string): string {
  const base = name
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 18);
  return `${base || "SUBJECT"}-${Math.floor(100 + Math.random() * 900)}`;
}

export default function AdminCreateInstancePage() {
  const snapshot = useWorkspaceSnapshot();
  const { activeAccount, request } = useAuth();
  const { reload } = useWorkspace();
  const facultyDirectory = snapshot.facultyDirectory;
  const studentDirectory = snapshot.studentDirectory;

  const [subjectName, setSubjectName] = useState("");
  const [year, setYear] = useState("2026");
  const [term, setTerm] = useState("Fall");
  const [tags, setTags] = useState<string[]>(["groupA", "form1"]);
  const [tagDraft, setTagDraft] = useState("");
  const [selectedTeachers, setSelectedTeachers] = useState<Set<string>>(
    () => new Set(),
  );
  const [selectedStudents, setSelectedStudents] = useState<Set<string>>(
    () => new Set(),
  );
  const [teacherQuery, setTeacherQuery] = useState("");
  const [studentQuery, setStudentQuery] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{
    text: string;
    tone: "success" | "neutral";
  } | null>(null);

  const filteredTeachers = facultyDirectory.filter((person) =>
    `${person.name} ${person.department ?? ""} ${person.email}`
      .toLowerCase()
      .includes(teacherQuery.toLowerCase()),
  );

  const filteredStudents = studentDirectory.filter((student) =>
    `${student.name} ${student.directoryId} ${student.form} ${student.email}`
      .toLowerCase()
      .includes(studentQuery.toLowerCase()),
  );

  const addTag = (rawTag: string) => {
    const tag = rawTag.trim();
    if (!tag) return;
    if (tags.some((existing) => existing.toLowerCase() === tag.toLowerCase())) {
      setTagDraft("");
      return;
    }
    setTags((prev) => [...prev, tag]);
    setTagDraft("");
    setNotice(null);
  };

  const removeTag = (tag: string) => {
    setTags((prev) => prev.filter((existing) => existing !== tag));
    setNotice(null);
  };

  const toggleTeacher = (teacherId: string) => {
    setSelectedTeachers((prev) => {
      const next = new Set(prev);
      if (next.has(teacherId)) next.delete(teacherId);
      else next.add(teacherId);
      return next;
    });
    setNotice(null);
  };

  const toggleStudent = (studentId: string) => {
    setSelectedStudents((prev) => {
      const next = new Set(prev);
      if (next.has(studentId)) next.delete(studentId);
      else next.add(studentId);
      return next;
    });
    setNotice(null);
  };

  const createInstance = async () => {
    if (!activeAccount || saving) return;
    const userId = activeAccount.user.id;
    const name = subjectName.trim();
    const academicYear = year.trim();
    if (!name || !academicYear || !term) {
      setNotice({
        text: "Add a subject name, year, and term before creating the instance.",
        tone: "neutral",
      });
      return;
    }
    if (selectedTeachers.size === 0) {
      setNotice({
        text: "Select at least one teacher for this instance.",
        tone: "neutral",
      });
      return;
    }
    if (selectedStudents.size === 0) {
      setNotice({
        text: "Enroll at least one student in this instance.",
        tone: "neutral",
      });
      return;
    }

    setSaving(true);
    setNotice(null);
    try {
      const catalog = await request<{
        items: Array<{ id: string; name: string }>;
      }>(
        userId,
        `/subjects/catalog?q=${encodeURIComponent(name)}`,
      );
      let subjectId = catalog.items.find(
        (subject) => subject.name.toLowerCase() === name.toLowerCase(),
      )?.id;
      if (!subjectId) {
        const createdCatalog = await request<{ subject: { id: string } }>(
          userId,
          "/subjects/catalog",
          {
            method: "POST",
            body: { code: catalogCode(name), name },
          },
        );
        subjectId = createdCatalog.subject.id;
      }

      const teacherIds = Array.from(selectedTeachers);
      const studentIds = Array.from(selectedStudents);
      const batchLabel = tags[0] ?? "General";
      await request(userId, "/subjects/instances", {
        method: "POST",
        body: {
          subjectId,
          academicYear,
          term,
          batchLabel,
          displayName: name,
          status: "open",
          tags,
          teacherIds,
          leadTeacherId: teacherIds[0] ?? null,
          studentIds,
        },
      });
      await reload();
      setNotice({
        text: `${name} instance created for ${term} ${academicYear} with ${tags.length} ${
          tags.length === 1 ? "tag" : "tags"
        }, ${selectedTeachers.size} ${
          selectedTeachers.size === 1 ? "teacher" : "teachers"
        }, and ${selectedStudents.size} ${
          selectedStudents.size === 1 ? "student" : "students"
        }.`,
        tone: "success",
      });
    } catch (error) {
      setNotice({
        text:
          error instanceof Error
            ? error.message
            : "Could not create the subject instance.",
        tone: "neutral",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={styles.page}>
      <PageHeader
        backTo="/admin/instances"
        title="New Subject Instance"
        subtitle="Define subject metadata, batch tags, and assign teachers and students."
        actions={
          <Button
            label={saving ? "Creating…" : "Create Instance"}
            icon={CheckCheck}
            disabled={saving}
            onClick={() => void createInstance()}
          />
        }
      />

      {notice ? <Notice tone={notice.tone}>{notice.text}</Notice> : null}

      <Card className={styles.metaCard}>
        <div className={styles.metaGrid}>
          <Field
            label="Subject Name"
            value={subjectName}
            onChange={setSubjectName}
            placeholder="e.g. Mathematics"
          />
          <Field
            label="Year"
            value={year}
            onChange={setYear}
            placeholder="2026"
          />
          <label className={styles.selectField}>
            <span className={styles.label}>Term</span>
            <select
              className={styles.select}
              value={term}
              onChange={(event) => {
                setTerm(event.target.value);
                setNotice(null);
              }}
            >
              <option value="Fall">Fall</option>
              <option value="Spring">Spring</option>
              <option value="Summer">Summer</option>
            </select>
          </label>
        </div>

        <div className={styles.divider} />

        <div className={styles.tagsSection}>
          <div className={styles.tagsHeader}>
            <span className={styles.label}>Tags</span>
            <span className={styles.tagsHint}>
              Type a custom tag or pick from presets
            </span>
          </div>

          <div className={styles.tagBox}>
            <div className={styles.tagChips}>
              {tags.map((tag) => (
                <span key={tag} className={styles.tagChip}>
                  {tag}
                  <button
                    type="button"
                    aria-label={`Remove tag ${tag}`}
                    className={styles.tagRemove}
                    onClick={() => removeTag(tag)}
                  >
                    <X size={13} strokeWidth={2.6} />
                  </button>
                </span>
              ))}
              <input
                value={tagDraft}
                onChange={(event) => setTagDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    addTag(tagDraft);
                  }
                }}
                placeholder="Type any tag (e.g. honors, lab)..."
                aria-label="Custom tag"
                className={styles.tagInput}
              />
            </div>
            <Button
              label="Add Tag"
              icon={Plus}
              size="sm"
              variant="secondary"
              onClick={() => addTag(tagDraft)}
            />
          </div>

          <div className={styles.presetRow}>
            <span className={styles.presetLabel}>Prewritten:</span>
            <div className={styles.presetChips}>
              {presetTags.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  aria-pressed={tags.includes(preset)}
                  className={styles.presetChip}
                  onClick={() => addTag(preset)}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Card>

      <div className={styles.columns}>
        <Card className={styles.panel}>
          <div className={styles.panelHeaderRow}>
            <div className={styles.panelHeader}>
              <h2 className={styles.panelTitle}>Teachers</h2>
              <p className={styles.panelSub}>
                Select faculty for this instance
              </p>
            </div>
            <Badge
              label={`${selectedTeachers.size} selected`}
              tone="neutral"
            />
          </div>

          <SearchField
            value={teacherQuery}
            onChange={setTeacherQuery}
            placeholder="Search teachers..."
            className={styles.panelSearch}
          />

          <div className={styles.optionList}>
            {filteredTeachers.length ? (
              filteredTeachers.map((person) => {
                const selected = selectedTeachers.has(person.id);
                return (
                  <button
                    key={person.id}
                    type="button"
                    aria-pressed={selected}
                    className={styles.optionRow}
                    onClick={() => toggleTeacher(person.id)}
                  >
                    <span className={styles.check}>
                      {selected ? (
                        <CheckCircle2 size={20} strokeWidth={2.1} />
                      ) : (
                        <Circle size={20} strokeWidth={1.9} />
                      )}
                    </span>
                    <Avatar
                      initials={person.initials}
                      tone={selected ? "dark" : "light"}
                      size={36}
                    />
                    <span className={styles.optionCopy}>
                      <span className={styles.optionName}>{person.name}</span>
                      <span className={styles.optionMeta}>
                        {person.department}
                      </span>
                    </span>
                  </button>
                );
              })
            ) : (
              <EmptyState
                icon={Search}
                title="No teachers found"
                message="Try another name or department."
              />
            )}
          </div>
        </Card>

        <Card className={styles.panel}>
          <div className={styles.panelHeaderRow}>
            <div className={styles.panelHeader}>
              <h2 className={styles.panelTitle}>Students</h2>
              <p className={styles.panelSub}>
                Enroll students in this instance
              </p>
            </div>
            <Badge
              label={`${selectedStudents.size} selected`}
              tone="neutral"
            />
          </div>

          <SearchField
            value={studentQuery}
            onChange={setStudentQuery}
            placeholder="Search students..."
            className={styles.panelSearch}
          />

          <div className={styles.optionList}>
            {filteredStudents.length ? (
              filteredStudents.map((student) => {
                const selected = selectedStudents.has(student.id);
                return (
                  <button
                    key={student.id}
                    type="button"
                    aria-pressed={selected}
                    className={styles.optionRow}
                    onClick={() => toggleStudent(student.id)}
                  >
                    <span className={styles.check}>
                      {selected ? (
                        <CheckCircle2 size={20} strokeWidth={2.1} />
                      ) : (
                        <Circle size={20} strokeWidth={1.9} />
                      )}
                    </span>
                    <Avatar
                      initials={student.initials}
                      tone="light"
                      size={36}
                    />
                    <span className={styles.optionCopy}>
                      <span className={styles.optionName}>{student.name}</span>
                      <span className={styles.optionMeta}>
                        ID #{student.directoryId} • {student.form}
                      </span>
                    </span>
                  </button>
                );
              })
            ) : (
              <EmptyState
                icon={Search}
                title="No students found"
                message="Try another name, directory ID, or form."
              />
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

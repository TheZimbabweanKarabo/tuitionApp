import { useState } from "react";
import { CheckCircle2, Circle, Search, UserPlus } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import {
  useWorkspace,
  useWorkspaceSnapshot,
} from "../../context/WorkspaceContext";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Notice,
  PageHeader,
  SearchField,
  SubjectIconTile,
  Toggle,
} from "../../components/ui";
import styles from "./AdminCreateProfilePage.module.css";

type ProfileType = "Faculty" | "Student";

function departmentCode(name: string): string {
  const base = name
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "")
    .slice(0, 10);
  return `${base || "DEPT"}${Math.floor(100 + Math.random() * 900)}`;
}

export default function AdminCreateProfilePage() {
  const snapshot = useWorkspaceSnapshot();
  const { activeAccount, request } = useAuth();
  const { reload } = useWorkspace();
  const subjects = snapshot.subjects;

  const [profileType, setProfileType] = useState<ProfileType>("Faculty");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [department, setDepartment] = useState("");
  const [directoryId, setDirectoryId] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [allowImmediate, setAllowImmediate] = useState(true);
  const [selectedSubjects, setSelectedSubjects] = useState<Set<string>>(
    () => new Set(),
  );
  const [subjectQuery, setSubjectQuery] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{
    text: string;
    tone: "success" | "neutral";
  } | null>(null);

  const filteredSubjects = subjects.filter((subject) =>
    `${subject.name} ${subject.adminBatchLabel} ${subject.term}`
      .toLowerCase()
      .includes(subjectQuery.toLowerCase()),
  );

  const toggleSubject = (subjectId: string) => {
    setSelectedSubjects((prev) => {
      const next = new Set(prev);
      if (next.has(subjectId)) next.delete(subjectId);
      else next.add(subjectId);
      return next;
    });
    setNotice(null);
  };

  const resolveDepartmentId = async (userId: string, name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return null;
    const list = await request<{
      items: Array<{ id: string; name: string }>;
    }>(userId, "/departments");
    const existing = list.items.find(
      (item) => item.name.toLowerCase() === trimmed.toLowerCase(),
    );
    if (existing) return existing.id;
    const created = await request<{ department: { id: string } }>(
      userId,
      "/departments",
      {
        method: "POST",
        body: { name: trimmed, code: departmentCode(trimmed) },
      },
    );
    return created.department.id;
  };

  const assignSubject = async (
    userId: string,
    subjectId: string,
    personId: string,
    role: ProfileType,
  ) => {
    if (role === "Student") {
      const current = await request<{
        items: Array<{ studentId: string }>;
      }>(userId, `/instances/${subjectId}/enrollments`);
      const studentIds = Array.from(
        new Set([...current.items.map((item) => item.studentId), personId]),
      );
      await request(userId, `/instances/${subjectId}/enrollments`, {
        method: "PUT",
        body: { studentIds },
      });
      return;
    }
    const detail = await request<{
      teachers: Array<{ teacherId: string; isLead: boolean }>;
    }>(userId, `/subjects/instances/${subjectId}`);
    const existingIds = detail.teachers.map((teacher) => teacher.teacherId);
    const lead = detail.teachers.find((teacher) => teacher.isLead);
    const teacherIds = Array.from(new Set([...existingIds, personId]));
    await request(userId, `/subjects/instances/${subjectId}/teachers`, {
      method: "PUT",
      body: {
        teacherIds,
        leadTeacherId: lead?.teacherId ?? teacherIds[0] ?? null,
      },
    });
  };

  const submit = async () => {
    if (!activeAccount || saving) return;
    const userId = activeAccount.user.id;
    if (!fullName.trim() || !email.trim()) {
      setNotice({
        text: "Add a full name and email address before creating the profile.",
        tone: "neutral",
      });
      return;
    }
    if (!directoryId.trim()) {
      setNotice({
        text: "Add a directory ID before creating the profile.",
        tone: "neutral",
      });
      return;
    }
    if (!password || password.length < 8) {
      setNotice({
        text: "Initial password must be at least 8 characters.",
        tone: "neutral",
      });
      return;
    }
    if (password !== confirmPassword) {
      setNotice({ text: "Passwords do not match.", tone: "neutral" });
      return;
    }

    setSaving(true);
    setNotice(null);
    try {
      const departmentId =
        profileType === "Faculty"
          ? await resolveDepartmentId(userId, department)
          : null;
      const created = await request<{ user: { id: string } }>(userId, "/users", {
        method: "POST",
        body: {
          email: email.trim(),
          password,
          fullName: fullName.trim(),
          role: profileType === "Faculty" ? "teacher" : "student",
          status: allowImmediate ? "active" : "closed",
          directoryId: directoryId.trim(),
          ...(profileType === "Faculty"
            ? { departmentId }
            : { form: department.trim() || null }),
        },
      });
      const personId = created.user.id;

      let assignmentError: string | null = null;
      for (const subjectId of selectedSubjects) {
        try {
          await assignSubject(userId, subjectId, personId, profileType);
        } catch (error) {
          assignmentError =
            error instanceof Error
              ? error.message
              : "Some subject assignments could not be saved.";
          break;
        }
      }
      await reload();
      if (assignmentError) {
        setNotice({
          text: `Profile created for ${fullName.trim()}, but ${assignmentError}`,
          tone: "neutral",
        });
        return;
      }
      setNotice({
        text: `${profileType} profile created for ${fullName.trim()} with ${selectedSubjects.size} assigned ${
          selectedSubjects.size === 1 ? "subject" : "subjects"
        }.`,
        tone: "success",
      });
      setPassword("");
      setConfirmPassword("");
    } catch (error) {
      setNotice({
        text:
          error instanceof Error
            ? error.message
            : "Could not create the profile.",
        tone: "neutral",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={styles.page}>
      <PageHeader
        backTo="/admin/people"
        title="Create New Profile"
        subtitle="Add a faculty member or student account and configure initial access."
        actions={
          <Button
            label={saving ? "Creating…" : "Create Profile"}
            icon={UserPlus}
            disabled={saving}
            onClick={() => void submit()}
          />
        }
      />

      {notice ? <Notice tone={notice.tone}>{notice.text}</Notice> : null}

      <div className={styles.columns}>
        <div className={styles.column}>
          <Card className={styles.card}>
            <div className={styles.cardHeaderRow}>
              <h2 className={styles.cardTitle}>Profile Details</h2>
              <div className={styles.typeSwitch} role="group" aria-label="Profile type">
                {(["Faculty", "Student"] as ProfileType[]).map((type) => (
                  <button
                    key={type}
                    type="button"
                    aria-pressed={profileType === type}
                    className={`${styles.typeButton} ${profileType === type ? styles.typeButtonActive : ""}`}
                    onClick={() => setProfileType(type)}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            <div className={styles.fieldGrid}>
              <Field
                label="Full Name"
                value={fullName}
                onChange={setFullName}
                placeholder="e.g. Dr. Clara Lin"
              />
              <Field
                label="Email Address"
                value={email}
                onChange={setEmail}
                placeholder="clara.lin@klas.edu"
                type="email"
              />
              <Field
                label={profileType === "Faculty" ? "Department" : "Form / Grade Level"}
                value={department}
                onChange={setDepartment}
                placeholder={
                  profileType === "Faculty"
                    ? "e.g. Mathematics Dept."
                    : "e.g. Form 1"
                }
              />
              <Field
                label="Directory ID"
                value={directoryId}
                onChange={setDirectoryId}
                placeholder={profileType === "Faculty" ? "FAC-108" : "STU-108"}
              />
            </div>
          </Card>

          <Card className={styles.card}>
            <div className={styles.cardHeader}>
              <h2 className={styles.cardTitle}>Password & Sign-In Access</h2>
              <p className={styles.cardSub}>
                Set an initial password and choose whether this person can sign
                in immediately.
              </p>
            </div>
            <div className={styles.fieldGrid}>
              <Field
                label="Initial Password"
                value={password}
                onChange={setPassword}
                placeholder="Minimum 8 characters"
                type="password"
              />
              <Field
                label="Confirm Password"
                value={confirmPassword}
                onChange={setConfirmPassword}
                placeholder="Re-enter password"
                type="password"
              />
            </div>
            <Toggle
              checked={allowImmediate}
              onChange={setAllowImmediate}
              label="Allow Immediate Sign-In"
              description="Account will be active as soon as it is created"
            />
          </Card>
        </div>

        <Card className={styles.card}>
          <div className={styles.assignHeader}>
            <div className={styles.cardHeader}>
              <h2 className={styles.cardTitle}>Assign Subjects</h2>
              <p className={styles.cardSub}>Optional initial subject instances</p>
            </div>
            <Badge label={`${selectedSubjects.size} selected`} tone="neutral" />
          </div>

          <SearchField
            value={subjectQuery}
            onChange={setSubjectQuery}
            placeholder="Search subjects..."
            className={styles.panelSearch}
          />

          <div className={styles.subjectList}>
            {filteredSubjects.length ? (
              filteredSubjects.map((subject) => {
                const selected = selectedSubjects.has(subject.id);
                return (
                  <button
                    key={subject.id}
                    type="button"
                    aria-pressed={selected}
                    className={`${styles.subjectOption} ${selected ? styles.subjectOptionActive : ""}`}
                    onClick={() => toggleSubject(subject.id)}
                  >
                    <span className={styles.radio}>
                      {selected ? (
                        <CheckCircle2 size={20} strokeWidth={2.1} />
                      ) : (
                        <Circle size={20} strokeWidth={1.9} />
                      )}
                    </span>
                    <SubjectIconTile
                      icon={subject.icon}
                      color={subject.color}
                      size={34}
                    />
                    <span className={styles.subjectCopy}>
                      <span className={styles.subjectName}>
                        {subject.name} — {subject.adminBatchLabel}
                      </span>
                      <span className={styles.subjectMeta}>
                        {subject.term} • {subject.adminBatchLabel}
                      </span>
                    </span>
                  </button>
                );
              })
            ) : (
              <EmptyState
                icon={Search}
                title="No subjects found"
                message="Try another subject name or tag."
              />
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

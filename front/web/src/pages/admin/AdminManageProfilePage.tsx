import { useState } from "react";
import { useParams } from "react-router-dom";
import {
  Ban,
  BookOpen,
  CheckCircle2,
  CircleMinus,
  KeyRound,
  Plus,
} from "lucide-react";
import type { DirectoryPerson, SubjectInstance } from "@tuition/shared";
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
  SubjectIconTile,
} from "../../components/ui";
import styles from "./AdminManageProfilePage.module.css";

export default function AdminManageProfilePage() {
  const params = useParams<{ personId: string }>();
  const snapshot = useWorkspaceSnapshot();
  const person = snapshot.directoryPeople.find(
    (item) => item.id === params.personId,
  );

  if (!person) {
    return (
      <div className={styles.page}>
        <PageHeader
          backTo="/admin/people"
          title="Profile unavailable"
          subtitle="This faculty or student account could not be found."
        />
        <EmptyState
          icon={BookOpen}
          title="Profile not found"
          message="Return to the directory and choose another person."
        />
      </div>
    );
  }

  return (
    <AdminManageProfileContent
      key={person.id}
      person={person}
      subjects={snapshot.subjects}
    />
  );
}

function AdminManageProfileContent({
  person,
  subjects,
}: {
  person: DirectoryPerson;
  subjects: SubjectInstance[];
}) {
  const { activeAccount, request } = useAuth();
  const { reload } = useWorkspace();
  const archived = person.status === "Archived";

  const [assignedIds, setAssignedIds] = useState<string[]>(
    person.assignedSubjectIds,
  );
  const [selectedAddId, setSelectedAddId] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [signInAllowed, setSignInAllowed] = useState(
    person.status === "Active",
  );
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{
    text: string;
    tone: "success" | "neutral";
  } | null>(null);

  const availableSubjects = subjects.filter(
    (subject) => !assignedIds.includes(subject.id),
  );
  const activeAddId = availableSubjects.some(
    (subject) => subject.id === selectedAddId,
  )
    ? selectedAddId
    : (availableSubjects[0]?.id ?? "");
  const assignedSubjects = assignedIds
    .map((id) => subjects.find((subject) => subject.id === id))
    .filter((subject): subject is SubjectInstance => Boolean(subject));
  const sectionLabel =
    person.role === "Faculty" ? "Assigned Subjects" : "Enrolled Subjects";

  const accessLabel = archived
    ? "Archived"
    : signInAllowed
      ? "Allowed"
      : "Blocked";
  const accessTone = archived
    ? "neutral"
    : signInAllowed
      ? "success"
      : "danger";

  const addSubject = async () => {
    if (!activeAccount || saving || !activeAddId) return;
    const userId = activeAccount.user.id;
    setSaving(true);
    setNotice(null);
    try {
      if (person.role === "Faculty") {
        const detail = await request<{
          teachers: Array<{ teacherId: string; isLead: boolean }>;
        }>(userId, `/subjects/instances/${activeAddId}`);
        const existingIds = detail.teachers.map((teacher) => teacher.teacherId);
        const lead = detail.teachers.find((teacher) => teacher.isLead);
        const teacherIds = Array.from(new Set([...existingIds, person.id]));
        await request(userId, `/subjects/instances/${activeAddId}/teachers`, {
          method: "PUT",
          body: {
            teacherIds,
            leadTeacherId: lead?.teacherId ?? teacherIds[0] ?? null,
          },
        });
      } else {
        const current = await request<{
          items: Array<{ studentId: string }>;
        }>(userId, `/instances/${activeAddId}/enrollments`);
        const studentIds = Array.from(
          new Set([...current.items.map((item) => item.studentId), person.id]),
        );
        await request(userId, `/instances/${activeAddId}/enrollments`, {
          method: "PUT",
          body: { studentIds },
        });
      }
      await reload();
      setAssignedIds((prev) =>
        prev.includes(activeAddId) ? prev : [...prev, activeAddId],
      );
      setNotice({
        text: `${subjects.find((subject) => subject.id === activeAddId)?.displayName ?? "Subject"} added to ${person.name}'s subjects.`,
        tone: "success",
      });
    } catch (error) {
      setNotice({
        text:
          error instanceof Error
            ? error.message
            : "Could not assign the subject.",
        tone: "neutral",
      });
    } finally {
      setSaving(false);
    }
  };

  const removeSubject = async (subjectId: string) => {
    if (!activeAccount || saving) return;
    const userId = activeAccount.user.id;
    setSaving(true);
    setNotice(null);
    try {
      if (person.role === "Faculty") {
        const detail = await request<{
          teachers: Array<{ teacherId: string; isLead: boolean }>;
        }>(userId, `/subjects/instances/${subjectId}`);
        const remaining = detail.teachers.filter(
          (teacher) => teacher.teacherId !== person.id,
        );
        const teacherIds = remaining.map((teacher) => teacher.teacherId);
        await request(userId, `/subjects/instances/${subjectId}/teachers`, {
          method: "PUT",
          body: {
            teacherIds,
            leadTeacherId: teacherIds[0] ?? null,
          },
        });
      } else {
        const current = await request<{
          items: Array<{ studentId: string }>;
        }>(userId, `/instances/${subjectId}/enrollments`);
        const studentIds = current.items
          .map((item) => item.studentId)
          .filter((studentId) => studentId !== person.id);
        await request(userId, `/instances/${subjectId}/enrollments`, {
          method: "PUT",
          body: { studentIds },
        });
      }
      await reload();
      setAssignedIds((prev) => prev.filter((id) => id !== subjectId));
      setNotice({
        text: `${subjects.find((subject) => subject.id === subjectId)?.displayName ?? "Subject"} removed from ${person.name}'s subjects.`,
        tone: "success",
      });
    } catch (error) {
      setNotice({
        text:
          error instanceof Error
            ? error.message
            : "Could not remove the subject.",
        tone: "neutral",
      });
    } finally {
      setSaving(false);
    }
  };

  const updatePassword = async () => {
    if (!activeAccount || saving) return;
    if (!newPassword || newPassword.length < 8) {
      setNotice({
        text: "Enter a new password with at least 8 characters.",
        tone: "neutral",
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setNotice({ text: "Passwords do not match.", tone: "neutral" });
      return;
    }
    setSaving(true);
    setNotice(null);
    try {
      await request(activeAccount.user.id, `/users/${person.id}`, {
        method: "PATCH",
        body: { password: newPassword },
      });
      setNewPassword("");
      setConfirmPassword("");
      setNotice({
        text: `Password updated for ${person.name}.`,
        tone: "success",
      });
    } catch (error) {
      setNotice({
        text:
          error instanceof Error
            ? error.message
            : "Could not update the password.",
        tone: "neutral",
      });
    } finally {
      setSaving(false);
    }
  };

  const toggleSignIn = async () => {
    if (!activeAccount || saving) return;
    const next = !signInAllowed;
    setSaving(true);
    setNotice(null);
    try {
      await request(activeAccount.user.id, `/users/${person.id}/status`, {
        method: "POST",
        body: { status: next ? "active" : "closed" },
      });
      await reload();
      setSignInAllowed(next);
      setNotice({
        text: next
          ? `Sign-in access restored for ${person.name}.`
          : `Sign-in access blocked for ${person.name}.`,
        tone: next ? "success" : "neutral",
      });
    } catch (error) {
      setNotice({
        text:
          error instanceof Error
            ? error.message
            : "Could not update sign-in access.",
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
        leading={
          <Avatar
            initials={person.initials}
            tone={person.role === "Faculty" ? "dark" : "light"}
            size={44}
          />
        }
        title={person.name}
        titleAccessory={
          <Badge
            label={
              archived
                ? "Archived"
                : signInAllowed
                  ? "Sign-In Active"
                  : "Sign-in blocked"
            }
            tone={
              archived
                ? "neutral"
                : signInAllowed
                  ? "success"
                  : "danger"
            }
          />
        }
        subtitle={`${person.role} • ${
          person.role === "Faculty"
            ? person.department
            : `ID #${person.directoryId} • ${person.form}`
        } • ${person.email}`}
      />

      {notice ? <Notice tone={notice.tone}>{notice.text}</Notice> : null}

      <div className={styles.columns}>
        <Card className={styles.card}>
          <div className={styles.cardHeader}>
            <h2 className={styles.cardTitle}>
              {sectionLabel} ({assignedSubjects.length})
            </h2>
            <p className={styles.cardSub}>
              Add or remove subject instances for {person.name}.
            </p>
          </div>

          <div className={styles.addRow}>
            <select
              className={styles.select}
              value={activeAddId}
              aria-label="Select subject instance to add"
              disabled={availableSubjects.length === 0 || saving}
              onChange={(event) => setSelectedAddId(event.target.value)}
            >
              {availableSubjects.length ? (
                availableSubjects.map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.displayName} ({subject.term})
                  </option>
                ))
              ) : (
                <option value="">All subject instances assigned</option>
              )}
            </select>
            <Button
              label="Add Subject"
              icon={Plus}
              size="sm"
              disabled={!activeAddId || saving}
              onClick={() => void addSubject()}
            />
          </div>

          <div className={styles.subjectList}>
            {assignedSubjects.length ? (
              assignedSubjects.map((subject) => (
                <Card
                  key={subject.id}
                  tone="paper"
                  className={styles.assignedCard}
                >
                  <SubjectIconTile
                    icon={subject.icon}
                    color={subject.color}
                    size={42}
                  />
                  <div className={styles.assignedCopy}>
                    <h3 className={styles.assignedName}>
                      {subject.displayName}
                    </h3>
                    <p className={styles.assignedMeta}>
                      {subject.term} • {subject.studentsCount} students
                    </p>
                  </div>
                  <Button
                    label="Remove"
                    icon={CircleMinus}
                    size="sm"
                    variant="dangerSoft"
                    disabled={saving}
                    onClick={() => void removeSubject(subject.id)}
                  />
                </Card>
              ))
            ) : (
              <EmptyState
                icon={BookOpen}
                title="No subjects assigned"
                message="Choose a subject instance above to assign it."
              />
            )}
          </div>
        </Card>

        <div className={styles.column}>
          <Card className={styles.card}>
            <div className={styles.cardHeader}>
              <h2 className={styles.cardTitle}>Change Password</h2>
              <p className={styles.cardSub}>
                Set a new temporary or permanent password for this account.
              </p>
            </div>
            <Field
              label="New Password"
              value={newPassword}
              onChange={setNewPassword}
              placeholder="Enter new password"
              type="password"
            />
            <Field
              label="Confirm Password"
              value={confirmPassword}
              onChange={setConfirmPassword}
              placeholder="Re-enter new password"
              type="password"
            />
            <Button
              label={saving ? "Updating…" : "Update Password"}
              icon={KeyRound}
              fullWidth
              disabled={saving}
              onClick={() => void updatePassword()}
            />
          </Card>

          <Card className={styles.card}>
            <div className={styles.signInHeader}>
              <h2 className={styles.cardTitle}>Sign-In Access</h2>
              <Badge label={accessLabel} tone={accessTone} />
            </div>
            <p className={styles.signInText}>
              {archived
                ? "This account is archived and cannot sign in to Klas."
                : signInAllowed
                  ? "This account is currently allowed to sign in to Klas."
                  : "This account is currently blocked from signing in to Klas."}
            </p>
            <Button
              label={
                archived
                  ? "Archived Account"
                  : signInAllowed
                    ? "Block Sign-In"
                    : "Allow Sign-In"
              }
              icon={archived ? undefined : signInAllowed ? Ban : CheckCircle2}
              variant={
                archived
                  ? "secondary"
                  : signInAllowed
                    ? "dangerSoft"
                    : "primary"
              }
              fullWidth
              disabled={archived || saving}
              onClick={() => void toggleSignIn()}
            />
          </Card>
        </div>
      </div>
    </div>
  );
}

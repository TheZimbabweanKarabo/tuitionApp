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
import {
  getDirectoryPerson,
  getSubject,
  subjectInstances,
} from "@tuition/shared";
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
  const person = getDirectoryPerson(params.personId ?? "elena-vance");
  const archived = person.status === "Archived";

  const [assignedIds, setAssignedIds] = useState<string[]>(
    person.assignedSubjectIds,
  );
  const [selectedAddId, setSelectedAddId] = useState(() => {
    const preferred = subjectInstances.find(
      (subject) =>
        subject.id === "linear-algebra-a" &&
        !person.assignedSubjectIds.includes(subject.id),
    );
    return (
      preferred?.id ??
      subjectInstances.find(
        (subject) => !person.assignedSubjectIds.includes(subject.id),
      )?.id ??
      ""
    );
  });
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [signInAllowed, setSignInAllowed] = useState(
    person.status === "Active",
  );
  const [notice, setNotice] = useState<{
    text: string;
    tone: "success" | "neutral";
  } | null>(null);

  const availableSubjects = subjectInstances.filter(
    (subject) => !assignedIds.includes(subject.id),
  );
  const activeAddId = availableSubjects.some(
    (subject) => subject.id === selectedAddId,
  )
    ? selectedAddId
    : (availableSubjects[0]?.id ?? "");
  const assignedSubjects = assignedIds.map(getSubject);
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

  const addSubject = () => {
    if (!activeAddId) return;
    const subject = getSubject(activeAddId);
    setAssignedIds((prev) => [...prev, activeAddId]);
    setNotice({
      text: `${subject.displayName} added to ${person.name}'s subjects.`,
      tone: "success",
    });
  };

  const removeSubject = (subjectId: string) => {
    const subject = getSubject(subjectId);
    setAssignedIds((prev) => prev.filter((id) => id !== subjectId));
    setNotice({
      text: `${subject.displayName} removed from ${person.name}'s subjects.`,
      tone: "success",
    });
  };

  const updatePassword = () => {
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
    setNewPassword("");
    setConfirmPassword("");
    setNotice({
      text: `Password updated for ${person.name}.`,
      tone: "success",
    });
  };

  const toggleSignIn = () => {
    const next = !signInAllowed;
    setSignInAllowed(next);
    setNotice({
      text: next
        ? `Sign-in access restored for ${person.name}.`
        : `Sign-in access blocked for ${person.name}.`,
      tone: next ? "success" : "neutral",
    });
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
              disabled={availableSubjects.length === 0}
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
              disabled={!activeAddId}
              onClick={addSubject}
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
                    onClick={() => removeSubject(subject.id)}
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
              label="Update Password"
              icon={KeyRound}
              fullWidth
              onClick={updatePassword}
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
              disabled={archived}
              onClick={toggleSignIn}
            />
          </Card>
        </div>
      </div>
    </div>
  );
}

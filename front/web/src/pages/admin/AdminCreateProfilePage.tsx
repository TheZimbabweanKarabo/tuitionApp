import { useState } from "react";
import { CheckCircle2, Circle, Search, UserPlus } from "lucide-react";
import { adminInstanceIds, getSubject } from "@tuition/shared";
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

const subjectTermTags: Record<string, string> = {
  "math-a": "Group A",
  "physics-b": "Form 1",
  "biology-a": "Form 1",
  "english-c": "Form 2",
};

export default function AdminCreateProfilePage() {
  const subjects = adminInstanceIds.map(getSubject);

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

  const submit = () => {
    if (!fullName.trim() || !email.trim()) {
      setNotice({
        text: "Add a full name and email address before creating the profile.",
        tone: "neutral",
      });
      return;
    }
    if (password && password.length < 8) {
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
    setNotice({
      text: `${profileType} profile created for ${fullName.trim()} with ${selectedSubjects.size} assigned ${
        selectedSubjects.size === 1 ? "subject" : "subjects"
      }.`,
      tone: "success",
    });
  };

  return (
    <div className={styles.page}>
      <PageHeader
        backTo="/admin/people"
        title="Create New Profile"
        subtitle="Add a faculty member or student account and configure initial access."
        actions={
          <Button label="Create Profile" icon={UserPlus} onClick={submit} />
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
                label="Department"
                value={department}
                onChange={setDepartment}
                placeholder="e.g. Mathematics Dept."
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
                        {subject.term} •{" "}
                        {subjectTermTags[subject.id] ?? subject.adminBatchLabel}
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

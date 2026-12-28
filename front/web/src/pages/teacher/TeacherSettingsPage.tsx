import { useState } from "react";
import { useParams } from "react-router-dom";
import { BookOpen, CalendarDays, CheckCircle2, MapPin } from "lucide-react";
import {
  subjectColorChoices,
  subjectIconChoices,
  type SubjectColor,
  type SubjectIcon,
  type SubjectInstance,
} from "@tuition/shared";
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
  SubjectIconTile,
} from "../../components/ui";
import {
  subjectIconMap,
  subjectTones,
} from "../../components/subjectVisuals";
import styles from "./TeacherSettingsPage.module.css";

export default function TeacherSettingsPage() {
  const params = useParams<{ subjectId: string }>();
  const snapshot = useWorkspaceSnapshot();
  const subject = snapshot.subjects.find(
    (item) => item.id === params.subjectId,
  );

  if (!subject) {
    return (
      <div className={styles.page}>
        <PageHeader
          backTo="/teacher/subjects"
          title="Subject unavailable"
          subtitle="This subject instance was not found for your account."
        />
        <EmptyState
          icon={BookOpen}
          title="Subject not found"
          message="Return to your subjects and choose another instance."
        />
      </div>
    );
  }

  return <TeacherSettingsForm key={subject.id} subject={subject} />;
}

function TeacherSettingsForm({ subject }: { subject: SubjectInstance }) {
  const { activeAccount, request } = useAuth();
  const { reload } = useWorkspace();
  const [displayName, setDisplayName] = useState(subject.displayName);
  const [welcomeNote, setWelcomeNote] = useState(subject.welcomeNote);
  const [icon, setIcon] = useState<SubjectIcon>(subject.icon);
  const [color, setColor] = useState<SubjectColor>(subject.color);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{
    text: string;
    tone: "success" | "neutral";
  } | null>(null);

  const save = async () => {
    if (!activeAccount || saving) return;
    if (!displayName.trim()) {
      setNotice({
        text: "Display name cannot be empty.",
        tone: "neutral",
      });
      return;
    }
    setSaving(true);
    setNotice(null);
    try {
      await request(
        activeAccount.user.id,
        `/subjects/instances/${subject.id}`,
        {
          method: "PATCH",
          body: {
            displayName: displayName.trim(),
            welcomeNote,
            iconKey: icon,
            colorKey: color,
          },
        },
      );
      await reload();
      setNotice({
        text: "Subject settings saved. Student and teacher cards updated.",
        tone: "success",
      });
    } catch (error) {
      setNotice({
        text:
          error instanceof Error
            ? error.message
            : "Could not save subject settings.",
        tone: "neutral",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={styles.page}>
      <PageHeader
        backTo="/teacher/subjects"
        title="Subject Settings"
        subtitle={`${subject.term} • ${subject.studentsCount} enrolled students`}
      />

      {notice ? <Notice tone={notice.tone}>{notice.text}</Notice> : null}

      <div className={styles.columns}>
        <div className={styles.column}>
          <Card className={styles.card}>
            <div className={styles.cardHeader}>
              <h2 className={styles.cardTitle}>Display</h2>
              <span className={styles.cardMeta}>
                Shown on student & teacher cards
              </span>
            </div>

            <div className={styles.previewCard}>
              <div className={styles.previewTop}>
                <SubjectIconTile icon={icon} color={color} size={48} />
                <div className={styles.previewCopy}>
                  <p className={styles.previewName}>
                    {displayName.trim() || subject.name}
                  </p>
                  <p className={styles.previewMeta}>
                    {subject.schedule} • {subject.room}
                  </p>
                </div>
              </div>
              <div className={styles.previewFooter}>
                <span className={styles.previewLabel}>Preview</span>
                <Badge
                  label={subject.status === "open" ? "Open" : "Closed"}
                  tone={subject.status === "open" ? "success" : "neutral"}
                />
              </div>
            </div>

            <div className={styles.group}>
              <span className={styles.groupLabel}>Display Icon</span>
              <div className={styles.iconGrid}>
                {subjectIconChoices.map((choice) => {
                  const active = choice === icon;
                  const IconComponent = subjectIconMap[choice];
                  const tone = subjectTones[color];
                  return (
                    <button
                      key={choice}
                      type="button"
                      aria-label={`Choose ${choice} icon`}
                      className={`${styles.iconChoice} ${active ? styles.iconChoiceActive : ""}`}
                      style={
                        active
                          ? { backgroundColor: tone.bg, color: tone.fg }
                          : undefined
                      }
                      onClick={() => {
                        setIcon(choice);
                        setNotice(null);
                      }}
                    >
                      <IconComponent size={21} strokeWidth={2} />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className={styles.group}>
              <span className={styles.groupLabel}>Subject Color</span>
              <div className={styles.colorGrid}>
                {subjectColorChoices.map((choice) => {
                  const active = choice.value === color;
                  return (
                    <button
                      key={choice.value}
                      type="button"
                      className={`${styles.colorChoice} ${active ? styles.colorChoiceActive : ""}`}
                      onClick={() => {
                        setColor(choice.value);
                        setNotice(null);
                      }}
                    >
                      <span
                        className={styles.colorDot}
                        style={{ backgroundColor: choice.hex }}
                      />
                      <span
                        className={`${styles.colorLabel} ${active ? styles.colorLabelActive : ""}`}
                      >
                        {choice.label}
                      </span>
                      {active ? (
                        <CheckCircle2 size={17} strokeWidth={2.2} />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          </Card>
        </div>

        <div className={styles.column}>
          <Card className={styles.card}>
            <div className={styles.cardHeader}>
              <h2 className={styles.cardTitle}>Details & Schedule</h2>
            </div>
            <Field
              label="Display Name"
              value={displayName}
              onChange={setDisplayName}
              placeholder="Subject display name"
            />
            <Field
              label="Course Welcome Note"
              value={welcomeNote}
              onChange={setWelcomeNote}
              placeholder="Welcome message shown to students"
              textarea
              rows={4}
            />
            <div className={styles.scheduleRow}>
              <span className={styles.scheduleChip}>
                <CalendarDays size={15} strokeWidth={2} />
                {subject.schedule}
              </span>
              <span className={styles.scheduleChip}>
                <MapPin size={15} strokeWidth={2} />
                {subject.room}
              </span>
            </div>
            <Button
              label={saving ? "Saving…" : "Save Changes"}
              size="lg"
              fullWidth
              disabled={!displayName.trim() || saving}
              onClick={() => void save()}
            />
          </Card>
        </div>
      </div>
    </div>
  );
}

import Ionicons from "@expo/vector-icons/Ionicons";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import {
  subjectColorChoices,
  subjectIconChoices,
  type SubjectColor,
  type SubjectIcon,
  type SubjectInstance,
} from "@tuition/shared";
import {
  Button,
  Card,
  DetailHeader,
  EmptyState,
  Field,
  Notice,
  Screen,
  SectionHeading,
  SubjectIconTile,
  subjectIconMap,
} from "../../../../components/ui";
import { useAuth } from "../../../../context/AuthContext";
import {
  useWorkspace,
  useWorkspaceSnapshot,
} from "../../../../context/WorkspaceContext";
import { useGoBack } from "../../../../lib/navigation";
import {
  colors,
  radius,
  spacing,
  subjectTones,
  typography,
} from "../../../../theme";

export default function TeacherSubjectSettingsScreen() {
  const snapshot = useWorkspaceSnapshot();
  const params = useLocalSearchParams<{ id: string }>();
  const subject = snapshot.subjects.find(
    (item) => item.id === String(params.id),
  );
  const goBack = useGoBack("/teacher/subjects");

  if (!subject) {
    return (
      <Screen>
        <DetailHeader
          title="Subject unavailable"
          subtitle="This subject instance was not found for your account."
          onBack={goBack}
        />
        <EmptyState
          icon="settings-outline"
          title="Subject not found"
          message="Choose a subject from your teaching schedule."
        />
      </Screen>
    );
  }

  return (
    <TeacherSettingsForm key={subject.id} subject={subject} goBack={goBack} />
  );
}

function TeacherSettingsForm({
  subject,
  goBack,
}: {
  subject: SubjectInstance;
  goBack: () => void;
}) {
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
    <Screen>
      <DetailHeader
        title="Subject Settings"
        subtitle={`${subject.term} • ${subject.studentsCount} enrolled students`}
        onBack={goBack}
      />

      <SectionHeading
        title="Display"
        meta="Shown on student & teacher cards"
      />
      <Card style={styles.previewCard}>
        <View style={styles.previewTop}>
          <SubjectIconTile icon={icon} color={color} size={48} />
          <View style={styles.previewCopy}>
            <Text style={styles.previewName}>
              {displayName.trim() || subject.name}
            </Text>
            <Text style={styles.previewMeta}>
              {subject.schedule} • {subject.room}
            </Text>
          </View>
        </View>
        <View style={styles.previewFooter}>
          <Text style={styles.previewLabel}>Preview</Text>
          <Text style={styles.previewBadge}>
            {subject.status === "open" ? "Open" : "Closed"}
          </Text>
        </View>
      </Card>

      <View style={styles.group}>
        <Text style={styles.groupLabel}>Display Icon</Text>
        <View style={styles.iconGrid}>
          {subjectIconChoices.map((choice) => {
            const active = choice === icon;
            const tone = subjectTones[color];
            return (
              <Pressable
                key={choice}
                onPress={() => {
                  setIcon(choice);
                  setNotice(null);
                }}
                accessibilityLabel={`Choose ${choice} icon`}
                style={[
                  styles.iconChoice,
                  active && {
                    borderColor: colors.ink,
                    backgroundColor: tone.bg,
                  },
                ]}
              >
                <Ionicons
                  name={subjectIconMap[choice]}
                  size={21}
                  color={active ? tone.fg : colors.muted}
                />
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.group}>
        <Text style={styles.groupLabel}>Subject Color</Text>
        <View style={styles.colorGrid}>
          {subjectColorChoices.map((choice) => {
            const active = choice.value === color;
            return (
              <Pressable
                key={choice.value}
                onPress={() => {
                  setColor(choice.value);
                  setNotice(null);
                }}
                style={[
                  styles.colorChoice,
                  active && styles.colorChoiceActive,
                ]}
              >
                <View
                  style={[
                    styles.colorDot,
                    { backgroundColor: choice.hex },
                  ]}
                />
                <Text
                  style={[
                    styles.colorLabel,
                    active && styles.colorLabelActive,
                  ]}
                >
                  {choice.label}
                </Text>
                {active ? (
                  <Ionicons
                    name="checkmark-circle"
                    size={17}
                    color={colors.text}
                  />
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </View>

      <SectionHeading title="Details & Schedule" />
      <Card style={styles.formCard}>
        <Field
          label="Display Name"
          value={displayName}
          onChangeText={setDisplayName}
          placeholder="Subject display name"
        />
        <Field
          label="Course Welcome Note"
          value={welcomeNote}
          onChangeText={setWelcomeNote}
          placeholder="Welcome message shown to students"
          multiline
          style={styles.noteField}
        />
        <View style={styles.scheduleRow}>
          <View style={styles.scheduleChip}>
            <Ionicons name="calendar-outline" size={15} color={colors.muted} />
            <Text style={styles.scheduleText}>{subject.schedule}</Text>
          </View>
          <View style={styles.scheduleChip}>
            <Ionicons name="location-outline" size={15} color={colors.muted} />
            <Text style={styles.scheduleText}>{subject.room}</Text>
          </View>
        </View>
        <Button
          label={saving ? "Saving…" : "Save Changes"}
          size="lg"
          onPress={() => void save()}
          disabled={saving || !displayName.trim()}
        />
      </Card>

      {notice ? <Notice text={notice.text} tone={notice.tone} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  previewCard: {
    gap: spacing.sm,
  },
  previewTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  previewCopy: {
    flex: 1,
    gap: 3,
  },
  previewName: {
    ...typography.cardTitle,
  },
  previewMeta: {
    ...typography.muted,
    fontSize: 12.5,
  },
  previewFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.xs,
  },
  previewLabel: {
    ...typography.tiny,
  },
  previewBadge: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.success,
    backgroundColor: colors.successSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    overflow: "hidden",
  },
  group: {
    gap: spacing.xs,
  },
  groupLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.text,
  },
  iconGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
  },
  iconChoice: {
    width: 52,
    height: 52,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: "transparent",
    alignItems: "center",
    justifyContent: "center",
  },
  colorGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
  },
  colorChoice: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    width: "48%",
    minWidth: 140,
    flexGrow: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: "transparent",
    paddingHorizontal: spacing.sm,
    paddingVertical: 11,
  },
  colorChoiceActive: {
    backgroundColor: colors.paper,
    borderColor: colors.ink,
  },
  colorDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  colorLabel: {
    flex: 1,
    fontSize: 13,
    fontWeight: "600",
    color: colors.muted,
  },
  colorLabelActive: {
    color: colors.text,
    fontWeight: "700",
  },
  formCard: {
    gap: spacing.md,
  },
  noteField: {
    minHeight: 110,
  },
  scheduleRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
  },
  scheduleChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.surface,
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  scheduleText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.muted,
  },
});

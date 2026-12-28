import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import {
  BrandHeader,
  Button,
  Card,
  Notice,
  PageTitle,
  Screen,
  SubjectIconTile,
  Toggle,
} from "../../../components/ui";
import { useAuth } from "../../../context/AuthContext";
import {
  useWorkspace,
  useWorkspaceSnapshot,
} from "../../../context/WorkspaceContext";
import { colors, spacing, typography } from "../../../theme";

export default function TeacherSubjectsScreen() {
  const router = useRouter();
  const snapshot = useWorkspaceSnapshot();
  const { activeAccount, request } = useAuth();
  const { reload } = useWorkspace();
  const teacher = snapshot.teacher;
  const [access, setAccess] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(
      snapshot.subjects.map((subject) => [subject.id, subject.status === "open"]),
    ),
  );
  const [savingId, setSavingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{
    text: string;
    tone: "success" | "neutral";
  } | null>(null);

  const toggleAccess = async (subjectId: string, value: boolean) => {
    if (!activeAccount || savingId) return;
    const subject = snapshot.subjects.find((item) => item.id === subjectId);
    if (!subject) return;
    const previous = access[subjectId] ?? subject.status === "open";
    setAccess((prev) => ({ ...prev, [subjectId]: value }));
    setSavingId(subjectId);
    setNotice(null);
    try {
      await request(activeAccount.user.id, `/subjects/instances/${subjectId}`, {
        method: "PATCH",
        body: { status: value ? "open" : "locked" },
      });
      await reload();
      setNotice({
        text: `Student access ${value ? "opened" : "closed"} for ${subject.displayName}.`,
        tone: "success",
      });
    } catch (error) {
      setAccess((prev) => ({ ...prev, [subjectId]: previous }));
      setNotice({
        text:
          error instanceof Error
            ? error.message
            : "Could not update student access.",
        tone: "neutral",
      });
    } finally {
      setSavingId(null);
    }
  };

  return (
    <Screen>
      <BrandHeader right="avatar" />
      <PageTitle
        title="My Subjects"
        subtitle={`Manage student access and batches taught by ${teacher?.name ?? snapshot.account.fullName}`}
      />
      {notice ? <Notice text={notice.text} tone={notice.tone} /> : null}
      <View style={styles.list}>
        {snapshot.subjects.map((subject) => {
          const isOpen = access[subject.id];
          return (
            <Card key={subject.id} style={styles.card}>
              <View style={styles.topRow}>
                <SubjectIconTile icon={subject.icon} color={subject.color} />
                <View style={styles.copy}>
                  <Text style={styles.title}>{subject.displayName}</Text>
                  <Text style={styles.meta}>
                    {subject.term} • {subject.studentsCount} Students enrolled
                  </Text>
                </View>
              </View>
              <View style={styles.bottomRow}>
                <View style={styles.accessRow}>
                  <Text
                    style={[
                      styles.accessLabel,
                      !isOpen && styles.accessLabelClosed,
                    ]}
                  >
                    Access {isOpen ? "Open" : "Closed"}
                  </Text>
                  <Toggle
                    value={isOpen}
                    onChange={(next) => void toggleAccess(subject.id, next)}
                  />
                </View>
                <Button
                  label="Manage"
                  size="sm"
                  onPress={() => router.push(`/teacher/subject/${subject.id}`)}
                />
              </View>
            </Card>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: spacing.sm,
  },
  card: {
    gap: spacing.md,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  copy: {
    flex: 1,
    gap: 3,
  },
  title: {
    ...typography.cardTitle,
  },
  meta: {
    ...typography.muted,
    fontSize: 12.5,
  },
  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  accessRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  accessLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.text,
  },
  accessLabelClosed: {
    color: colors.muted,
  },
});

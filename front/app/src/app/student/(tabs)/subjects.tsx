import Ionicons from "@expo/vector-icons/Ionicons";
import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import {
  BrandHeader,
  Button,
  Card,
  EmptyState,
  Notice,
  PageTitle,
  PressableCard,
  Screen,
  SearchField,
  SubjectIconTile,
} from "../../../components/ui";
import { useWorkspaceSnapshot } from "../../../context/WorkspaceContext";
import { colors, spacing, typography } from "../../../theme";

export default function StudentSubjectsScreen() {
  const router = useRouter();
  const snapshot = useWorkspaceSnapshot();
  const [query, setQuery] = useState("");
  const [lockedNotice, setLockedNotice] = useState<string | null>(null);
  const term = snapshot.subjects[0]?.term ?? "your current term";

  const subjects = snapshot.subjects.filter((subject) =>
    `${subject.displayName} ${subject.teacher} ${subject.term}`
      .toLowerCase()
      .includes(query.toLowerCase()),
  );

  const openSubject = (subjectId: string) => {
    const subject = snapshot.subjects.find((item) => item.id === subjectId);
    if (!subject) return;
    if (subject.status === "locked") {
      setLockedNotice(
        `${subject.displayName} is locked while your teacher updates grades.`,
      );
      return;
    }
    setLockedNotice(null);
    router.push(`/student/subject/${subject.id}`);
  };

  return (
    <Screen>
      <BrandHeader
        right="bell"
        onRightPress={() =>
          setLockedNotice("No new notifications. You're all caught up.")
        }
      />
      <PageTitle
        title="All Subjects"
        subtitle={`${snapshot.subjects.length} enrolled subject instances for ${term}`}
      />
      <SearchField
        value={query}
        onChangeText={setQuery}
        placeholder="Filter subjects..."
      />
      {lockedNotice ? <Notice text={lockedNotice} tone="neutral" /> : null}

      <View style={styles.list}>
        {subjects.length ? (
          subjects.map((subject) => (
            <PressableCard
              key={subject.id}
              onPress={() => openSubject(subject.id)}
              style={styles.subjectCard}
            >
              <SubjectIconTile icon={subject.icon} color={subject.color} />
              <View style={styles.subjectCopy}>
                <Text style={styles.subjectTitle}>{subject.displayName}</Text>
                <Text style={styles.subjectMeta}>
                  {subject.teacher} • {subject.term}
                </Text>
              </View>
              {subject.status === "locked" ? (
                <View style={styles.lockCircle}>
                  <Ionicons
                    name="lock-closed-outline"
                    size={17}
                    color={colors.muted}
                  />
                </View>
              ) : (
                <Button
                  label="Open"
                  size="sm"
                  onPress={() => openSubject(subject.id)}
                />
              )}
            </PressableCard>
          ))
        ) : (
          <EmptyState
            icon="search-outline"
            title="No subjects found"
            message="Try a different subject name or teacher."
          />
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: spacing.sm,
  },
  subjectCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  subjectCopy: {
    flex: 1,
    gap: 3,
  },
  subjectTitle: {
    ...typography.cardTitle,
  },
  subjectMeta: {
    ...typography.muted,
    fontSize: 12.5,
  },
  lockCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
});

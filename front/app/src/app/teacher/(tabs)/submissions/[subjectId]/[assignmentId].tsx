import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import {
  Avatar,
  Button,
  Card,
  DetailHeader,
  EmptyState,
  Screen,
  SearchField,
} from "../../../../../components/ui";
import { DueCountdown } from "../../../../../components/DueCountdown";
import { useWorkspaceSnapshot } from "../../../../../context/WorkspaceContext";
import { useGoBack } from "../../../../../lib/navigation";
import { colors, spacing, typography } from "../../../../../theme";

export default function TeacherSubmissionsScreen() {
  const router = useRouter();
  const snapshot = useWorkspaceSnapshot();
  const params = useLocalSearchParams<{
    subjectId: string;
    assignmentId: string;
  }>();
  const subject = snapshot.subjects.find(
    (item) => item.id === String(params.subjectId),
  );
  const assignmentId = String(params.assignmentId);
  const detail = snapshot.assignmentDetails[assignmentId];
  const roster = subject
    ? (snapshot.studentRosterBySubject[subject.id] ?? [])
    : [];
  const studentById = new Map(roster.map((student) => [student.id, student]));
  const rows = snapshot.submissionRoster[assignmentId] ?? [];
  const goBack = useGoBack(
    subject ? `/teacher/subject/${subject.id}?tab=content` : "/teacher/subjects",
  );
  const [query, setQuery] = useState("");

  if (!subject || !detail) {
    return (
      <Screen>
        <DetailHeader
          title="Assignment unavailable"
          subtitle="This assignment could not be found for your account."
          onBack={goBack}
        />
        <EmptyState
          icon="search-outline"
          title="Assignment not found"
          message="Choose a subject and assignment from your subjects."
        />
      </Screen>
    );
  }

  const filtered = rows.filter((entry) => {
    const student = studentById.get(entry.studentId);
    return `${student?.name ?? ""} ${student?.directoryId ?? ""}`
      .toLowerCase()
      .includes(query.toLowerCase());
  });
  const submittedCount = rows.filter((entry) => entry.submitted).length;

  return (
    <Screen>
      <DetailHeader
        title={detail.title}
        subtitle={`${subject.displayName} • ${submittedCount}/${rows.length} submitted`}
        onBack={goBack}
      />

      <DueCountdown dueAt={detail.dueAt} />

      <SearchField
        value={query}
        onChangeText={setQuery}
        placeholder="Search students..."
      />

      <View style={styles.list}>
        {filtered.length ? (
          filtered.map((entry) => {
            const student = studentById.get(entry.studentId);
            const name = student?.name ?? "Student";
            const initials = student?.initials ?? "S";
            return (
              <Card key={entry.studentId} style={styles.card}>
                <Avatar initials={initials} />
                <View style={styles.copy}>
                  <Text style={styles.name}>{name}</Text>
                  <Text style={styles.meta}>{entry.submittedLabel}</Text>
                </View>
                {entry.submitted ? (
                  <Button
                    label="View"
                    size="sm"
                    variant="secondary"
                    onPress={() =>
                      router.push(
                        `/teacher/submission/${subject.id}/${assignmentId}/${entry.studentId}`,
                      )
                    }
                  />
                ) : (
                  <Pressable
                    onPress={() =>
                      router.push(
                        `/teacher/submission/${subject.id}/${assignmentId}/${entry.studentId}`,
                      )
                    }
                  >
                    <Text style={styles.pending}>Pending</Text>
                  </Pressable>
                )}
              </Card>
            );
          })
        ) : (
          <EmptyState
            icon="search-outline"
            title="No students found"
            message="Try a different name or directory ID."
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
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  copy: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.text,
  },
  meta: {
    ...typography.muted,
    fontSize: 12,
  },
  pending: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.muted,
    paddingHorizontal: spacing.xs,
  },
});

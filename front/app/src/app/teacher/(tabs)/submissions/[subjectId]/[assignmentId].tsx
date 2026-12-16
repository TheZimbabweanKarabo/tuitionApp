import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import {
  getAssignment,
  getAssignmentDetail,
  getRosterStudent,
  getSubject,
  getSubmissions,
} from "@tuition/shared";
import {
  Avatar,
  Button,
  Card,
  DetailHeader,
  EmptyState,
  Screen,
  SearchField,
} from "../../../../../components/ui";
import { useGoBack } from "../../../../../lib/navigation";
import { colors, spacing, typography } from "../../../../../theme";

export default function TeacherSubmissionsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    subjectId: string;
    assignmentId: string;
  }>();
  const subject = getSubject(String(params.subjectId));
  const assignmentId = String(params.assignmentId);
  const assignment = getAssignment(assignmentId);
  const detail = getAssignmentDetail(assignmentId);
  const goBack = useGoBack(`/teacher/subject/${subject.id}?tab=content`);

  const [query, setQuery] = useState("");
  const rows = getSubmissions(assignmentId);
  const filtered = rows.filter((entry) => {
    const student = getRosterStudent(entry.studentId);
    return `${student.name} ${student.directoryId}`
      .toLowerCase()
      .includes(query.toLowerCase());
  });

  return (
    <Screen>
      <DetailHeader
        title={assignment?.title ?? detail.title}
        subtitle={`${subject.displayName} • 18/24 submitted`}
        onBack={goBack}
      />
      <SearchField
        value={query}
        onChangeText={setQuery}
        placeholder="Search students..."
      />

      <View style={styles.list}>
        {filtered.length ? (
          filtered.map((entry) => {
            const student = getRosterStudent(entry.studentId);
            return (
              <Card key={entry.studentId} style={styles.card}>
                <Avatar initials={student.initials} />
                <View style={styles.copy}>
                  <Text style={styles.name}>{student.name}</Text>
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

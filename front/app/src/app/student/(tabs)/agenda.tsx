import Ionicons from "@expo/vector-icons/Ionicons";
import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import type { AssignmentItem } from "@tuition/shared";
import {
  Badge,
  BrandHeader,
  Button,
  EmptyState,
  FilterChips,
  PageTitle,
  PressableCard,
  Screen,
  SubjectIconTile,
} from "../../../components/ui";
import { useWorkspaceSnapshot } from "../../../context/WorkspaceContext";
import { colors, spacing, typography } from "../../../theme";

const statusMeta: Record<
  AssignmentItem["status"],
  { label: string; tone: "success" | "warning" | "danger"; filter: string }
> = {
  pending: { label: "Pending", tone: "warning", filter: "Pending" },
  submitted: { label: "Submitted", tone: "success", filter: "Submitted" },
  "past-due": { label: "Past Due", tone: "danger", filter: "Past Due" },
};

export default function StudentAgendaScreen() {
  const router = useRouter();
  const snapshot = useWorkspaceSnapshot();
  const [filter, setFilter] = useState("All");

  const rows = snapshot.allAssignments.flatMap((assignment) => {
    const subject = snapshot.subjects.find(
      (item) => item.id === assignment.subjectId,
    );
    return subject ? [{ assignment, subject }] : [];
  });
  const filtered = rows.filter(({ assignment }) => {
    if (filter === "All") return true;
    return statusMeta[assignment.status].filter === filter;
  });

  return (
    <Screen>
      <BrandHeader right="bell" />
      <PageTitle
        title="Assignments"
        subtitle="Everything due across your enrolled subjects"
      />
      <FilterChips
        options={["All", "Pending", "Submitted", "Past Due"]}
        value={filter}
        onChange={setFilter}
      />
      <View style={styles.list}>
        {filtered.length ? (
          filtered.map(({ assignment, subject }) => {
            const meta = statusMeta[assignment.status];
            return (
              <PressableCard
                key={assignment.id}
                onPress={() =>
                  router.push(`/student/assignment/${assignment.id}`)
                }
                style={styles.card}
              >
                <SubjectIconTile icon={subject.icon} color={subject.color} />
                <View style={styles.copy}>
                  <Text style={styles.subject}>{subject.displayName}</Text>
                  <Text style={styles.title}>{assignment.title}</Text>
                  <Text style={styles.meta}>
                    {assignment.submittedLabel ?? assignment.dueLabel} •{" "}
                    {assignment.points} pts
                  </Text>
                  <Badge label={meta.label} tone={meta.tone} />
                </View>
                <Button
                  label={assignment.actionLabel}
                  size="sm"
                  variant={
                    assignment.actionLabel === "Open" ? "primary" : "secondary"
                  }
                  onPress={() =>
                    router.push(`/student/assignment/${assignment.id}`)
                  }
                />
              </PressableCard>
            );
          })
        ) : (
          <EmptyState
            icon="checkmark-done-outline"
            title="Nothing here"
            message="No assignments match this filter right now."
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
    alignItems: "flex-start",
    gap: spacing.sm,
  },
  copy: {
    flex: 1,
    gap: 4,
    alignItems: "flex-start",
  },
  subject: {
    ...typography.tiny,
    textTransform: "uppercase",
  },
  title: {
    ...typography.cardTitle,
  },
  meta: {
    ...typography.muted,
    fontSize: 12.5,
  },
});

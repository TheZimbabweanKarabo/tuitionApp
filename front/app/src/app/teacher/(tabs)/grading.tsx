import Ionicons from "@expo/vector-icons/Ionicons";
import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import {
  Badge,
  BrandHeader,
  Button,
  Card,
  EmptyState,
  PageTitle,
  Screen,
  SectionHeading,
  SubjectIconTile,
  SubjectSelector,
} from "../../../components/ui";
import { useWorkspaceSnapshot } from "../../../context/WorkspaceContext";
import { colors, spacing, typography } from "../../../theme";

export default function TeacherGradingScreen() {
  const router = useRouter();
  const snapshot = useWorkspaceSnapshot();
  const [selectedSubjectId, setSelectedSubjectId] = useState(
    snapshot.subjects[0]?.id ?? "",
  );
  const selectedSubject =
    snapshot.subjects.find((subject) => subject.id === selectedSubjectId) ??
    snapshot.subjects[0];
  const subjectOptions = snapshot.subjects.map((subject) => ({
    id: subject.id,
    label: subject.displayName,
    icon: subject.icon,
    color: subject.color,
  }));

  if (!selectedSubject) {
    return (
      <Screen>
        <BrandHeader right="avatar" />
        <PageTitle
          title="Grading"
          subtitle="Review scores and grade submissions across your subjects"
        />
        <EmptyState
          icon="clipboard-outline"
          title="No subjects yet"
          message="You have not been assigned any subject instances."
        />
      </Screen>
    );
  }

  const assessments = snapshot.teacherAssessments.filter(
    (assessment) => assessment.subjectId === selectedSubject.id,
  );
  const ungradedCount = assessments.reduce(
    (total, assessment) =>
      total + (assessment.totalCount - assessment.gradedCount),
    0,
  );

  return (
    <Screen>
      <BrandHeader right="avatar" />
      <PageTitle
        title="Grading"
        subtitle="Review scores and grade submissions across your subjects"
      />
      <SubjectSelector
        options={subjectOptions}
        value={selectedSubject.id}
        onChange={setSelectedSubjectId}
      />
      <Card style={styles.summaryCard}>
        <View style={styles.summaryIcon}>
          <Ionicons name="create-outline" size={20} color={colors.text} />
        </View>
        <View style={styles.summaryCopy}>
          <Text style={styles.summaryTitle}>
            {assessments.length
              ? `${ungradedCount} ${
                  ungradedCount === 1 ? "submission" : "submissions"
                } to grade`
              : "No assessments yet"}
          </Text>
          <Text style={styles.summaryMeta}>
            {assessments.length
              ? ungradedCount
                ? `${selectedSubject.displayName} needs attention first.`
                : `${selectedSubject.displayName} is fully graded.`
              : `${selectedSubject.displayName} has no assessments to grade.`}
          </Text>
        </View>
      </Card>

      <SectionHeading
        title="Assessments"
        meta={`${assessments.length} total`}
      />
      {assessments.length ? (
        <View style={styles.list}>
          {assessments.map((assessment) => (
            <Card key={assessment.id} style={styles.card}>
              <SubjectIconTile
                icon={selectedSubject.icon}
                color={selectedSubject.color}
              />
            <View style={styles.copy}>
              <Text style={styles.title}>{assessment.title}</Text>
              <Text style={styles.meta}>
                {selectedSubject.displayName} • {assessment.gradedCount}/
                {assessment.totalCount} graded
              </Text>
              <Badge
                label={`Class avg ${assessment.classAverage}%`}
                tone="neutral"
              />
            </View>
            <Button
              label="Open"
              size="sm"
                onPress={() =>
                  router.push(
                    `/teacher/grade-entry/${selectedSubject.id}/${assessment.id}`,
                  )
                }
              />
            </Card>
          ))}
        </View>
      ) : (
        <EmptyState
          icon="clipboard-outline"
          title="No assessments yet"
          message={`${selectedSubject.displayName} doesn't have any assessments to grade yet.`}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  summaryCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  summaryIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.paper,
    alignItems: "center",
    justifyContent: "center",
  },
  summaryCopy: {
    flex: 1,
    gap: 2,
  },
  summaryTitle: {
    ...typography.cardTitle,
  },
  summaryMeta: {
    ...typography.muted,
    fontSize: 12.5,
  },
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
    alignItems: "flex-start",
    gap: 3,
  },
  title: {
    ...typography.cardTitle,
  },
  meta: {
    ...typography.muted,
    fontSize: 12,
  },
});

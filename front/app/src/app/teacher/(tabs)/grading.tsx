import Ionicons from "@expo/vector-icons/Ionicons";
import { useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import {
  currentTeacher,
  getSubject,
  teacherAssessments,
} from "@tuition/shared";
import {
  Badge,
  BrandHeader,
  Button,
  Card,
  PageTitle,
  Screen,
  SectionHeading,
  SubjectIconTile,
} from "../../../components/ui";
import { colors, spacing, typography } from "../../../theme";

export default function TeacherGradingScreen() {
  const router = useRouter();
  const math = getSubject("math-a");

  return (
    <Screen>
      <BrandHeader right="avatar" />
      <PageTitle
        title="Grading"
        subtitle="Review scores and grade submissions across your subjects"
      />
      <Card style={styles.summaryCard}>
        <View style={styles.summaryIcon}>
          <Ionicons name="create-outline" size={20} color={colors.text} />
        </View>
        <View style={styles.summaryCopy}>
          <Text style={styles.summaryTitle}>
            {currentTeacher.submissionsToGrade} submissions to grade
          </Text>
          <Text style={styles.summaryMeta}>
            Mathematics — Batch A needs attention first.
          </Text>
        </View>
      </Card>

      <SectionHeading title="Assessments" meta={`${teacherAssessments.length} total`} />
      <View style={styles.list}>
        {teacherAssessments.map((assessment) => (
          <Card key={assessment.id} style={styles.card}>
            <SubjectIconTile icon={math.icon} color={math.color} />
            <View style={styles.copy}>
              <Text style={styles.title}>{assessment.title}</Text>
              <Text style={styles.meta}>
                {math.displayName} • {assessment.gradedCount}/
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
                  `/teacher/grade-entry/math-a/${assessment.id}`,
                )
              }
            />
          </Card>
        ))}
      </View>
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

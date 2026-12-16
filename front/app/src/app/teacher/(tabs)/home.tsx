import Ionicons from "@expo/vector-icons/Ionicons";
import { useRouter, type Href } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import {
  currentTeacher,
  teacherHomeActivity,
} from "@tuition/shared";
import {
  BrandHeader,
  Button,
  Card,
  Screen,
  SectionHeading,
} from "../../../components/ui";
import {
  colors,
  radius,
  spacing,
  subjectTones,
  typography,
} from "../../../theme";

const icons = {
  clock: "time-outline",
  lab: "flask-outline",
  table: "grid-outline",
} as const;

export default function TeacherHomeScreen() {
  const router = useRouter();

  return (
    <Screen>
      <BrandHeader right="avatar" />
      <Card style={styles.heroCard}>
        <Text style={styles.heroText}>
          Hello, {currentTeacher.greetingName}!
        </Text>
        <Text style={styles.heroSubtext}>
          {currentTeacher.submissionsToGrade} submissions are ready for your
          review.
        </Text>
      </Card>

      <View style={styles.metricsRow}>
        <Card style={styles.metricCard}>
          <Text style={styles.metricNumber}>
            {currentTeacher.activeSubjects}
          </Text>
          <View style={styles.metricCopy}>
            <Text style={styles.metricLabel}>Active</Text>
            <Text style={styles.metricLabel}>Subjects</Text>
          </View>
        </Card>
        <Card style={styles.metricCard}>
          <Text style={styles.metricNumber}>
            {currentTeacher.submissionsToGrade}
          </Text>
          <View style={styles.metricCopy}>
            <Text style={styles.metricLabel}>Submissions</Text>
            <Text style={styles.metricLabel}>to Grade</Text>
          </View>
        </Card>
      </View>

      <SectionHeading title="Recent Activity" />
      <View style={styles.list}>
        {teacherHomeActivity.map((activity) => {
          const tone = subjectTones[activity.tone];
          return (
            <Card key={activity.id} style={styles.activityCard}>
              <View style={[styles.activityIcon, { backgroundColor: tone.bg }]}>
                <Ionicons
                  name={icons[activity.icon]}
                  size={20}
                  color={tone.fg}
                />
              </View>
              <View style={styles.activityCopy}>
                <Text style={styles.activityTitle}>{activity.title}</Text>
                <Text style={styles.activityMeta}>{activity.subtitle}</Text>
              </View>
              <Button
                label={activity.actionLabel}
                size="sm"
                variant={
                  activity.actionStyle === "dark" ? "primary" : "secondary"
                }
                onPress={() => router.push(activity.target as Href)}
              />
            </Card>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.surface,
  },
  heroText: {
    ...typography.hero,
  },
  heroSubtext: {
    ...typography.muted,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 6,
    maxWidth: 240,
  },
  metricsRow: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  metricCard: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  metricNumber: {
    fontSize: 30,
    lineHeight: 34,
    fontWeight: "800",
    letterSpacing: -0.8,
    color: colors.text,
  },
  metricCopy: {
    flex: 1,
  },
  metricLabel: {
    ...typography.muted,
    fontSize: 12,
    lineHeight: 16,
  },
  list: {
    gap: spacing.sm,
  },
  activityCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    borderRadius: radius.lg,
  },
  activityIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  activityCopy: {
    flex: 1,
    gap: 3,
  },
  activityTitle: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "700",
    color: colors.text,
  },
  activityMeta: {
    fontSize: 12.5,
    lineHeight: 17,
    fontWeight: "500",
    color: colors.muted,
  },
});

import Ionicons from "@expo/vector-icons/Ionicons";
import { useRouter, type Href } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import {
  BrandHeader,
  Button,
  Card,
  EmptyState,
  Screen,
  SectionHeading,
} from "../../../components/ui";
import { useWorkspaceSnapshot } from "../../../context/WorkspaceContext";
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

function mobileTarget(target: string): Href {
  const match = target.match(/^\/teacher\/subject\/([^/]+)\/grades$/);
  if (match) return `/teacher/subject/${match[1]}?tab=grades`;
  return target as Href;
}

export default function TeacherHomeScreen() {
  const router = useRouter();
  const snapshot = useWorkspaceSnapshot();
  const teacher = snapshot.teacher;

  if (!teacher) {
    return (
      <Screen>
        <BrandHeader right="avatar" />
        <EmptyState
          icon="person-outline"
          title="Teacher profile unavailable"
          message="Your teacher workspace could not be loaded for this account."
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <BrandHeader right="avatar" />
      <Card style={styles.heroCard}>
        <Text style={styles.heroText}>Hello, {teacher.greetingName}!</Text>
        <Text style={styles.heroSubtext}>
          {teacher.submissionsToGrade} submissions are ready for your review.
        </Text>
      </Card>

      <View style={styles.metricsRow}>
        <Card style={styles.metricCard}>
          <Text style={styles.metricNumber}>{teacher.activeSubjects}</Text>
          <View style={styles.metricCopy}>
            <Text style={styles.metricLabel}>Active</Text>
            <Text style={styles.metricLabel}>Subjects</Text>
          </View>
        </Card>
        <Card style={styles.metricCard}>
          <Text style={styles.metricNumber}>{teacher.submissionsToGrade}</Text>
          <View style={styles.metricCopy}>
            <Text style={styles.metricLabel}>Submissions</Text>
            <Text style={styles.metricLabel}>to Grade</Text>
          </View>
        </Card>
      </View>

      <SectionHeading title="Recent Activity" />
      <View style={styles.list}>
        {snapshot.teacherHomeActivity.map((activity) => {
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
                onPress={() => router.push(mobileTarget(activity.target))}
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

import Ionicons from "@expo/vector-icons/Ionicons";
import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import {
  Avatar,
  Badge,
  BrandHeader,
  Button,
  Card,
  EmptyState,
  FilterChips,
  Notice,
  PressableCard,
  Screen,
  SectionHeading,
  SubjectIconTile,
  subjectIconMap,
} from "../../../components/ui";
import { useWorkspaceSnapshot } from "../../../context/WorkspaceContext";
import {
  colors,
  radius,
  spacing,
  subjectTones,
  typography,
} from "../../../theme";

const activityIcons = {
  file: "document-text-outline",
  flash: "flash-outline",
  lab: "flask-outline",
  book: "book-outline",
} as const;

export default function StudentHomeScreen() {
  const router = useRouter();
  const snapshot = useWorkspaceSnapshot();
  const [filter, setFilter] = useState("All");
  const [notification, setNotification] = useState<string | null>(null);
  const student = snapshot.student;

  if (!student) {
    return (
      <Screen>
        <BrandHeader right="bell" />
        <EmptyState
          icon="person-outline"
          title="Student profile unavailable"
          message="Your student profile could not be loaded for this account."
        />
      </Screen>
    );
  }

  const continueSubject =
    snapshot.subjects.find((subject) => subject.status === "open") ??
    snapshot.subjects[0];
  const activities = snapshot.studentHomeActivities.filter((activity) => {
    if (filter === "All") return true;
    if (filter === "Materials") return activity.category === "materials";
    return activity.category === "deadlines";
  });

  return (
    <Screen>
      <BrandHeader
        right="bell"
        onRightPress={() =>
          setNotification(
            notification
              ? null
              : `You have ${snapshot.studentHomeActivities.length} recent updates from your teachers.`,
          )
        }
      />
      <Card style={styles.heroCard}>
        <Text style={styles.heroText}>Hello, {student.firstName}!</Text>
        <Text style={styles.heroSubtext}>It&apos;s good to see you again.</Text>
      </Card>

      {notification ? <Notice text={notification} tone="neutral" /> : null}

      {continueSubject ? (
        <PressableCard
          onPress={() => router.push(`/student/subject/${continueSubject.id}`)}
          style={styles.continueCard}
        >
          <SubjectIconTile
            icon={continueSubject.icon}
            color={continueSubject.color}
          />
          <View style={styles.continueCopy}>
            <Text style={styles.continueTitle}>
              {continueSubject.displayName}
            </Text>
            <Text style={styles.continueMeta}>by {continueSubject.teacher}</Text>
          </View>
          <Button
            label="Continue"
            size="sm"
            onPress={() => router.push(`/student/subject/${continueSubject.id}`)}
          />
        </PressableCard>
      ) : null}

      <SectionHeading title="Recent Activity" />
      <FilterChips
        options={["All", "Materials", "Deadlines"]}
        value={filter}
        onChange={setFilter}
      />

      <View style={styles.list}>
        {activities.map((activity) => {
          const subject = snapshot.subjects.find(
            (item) => item.id === activity.subjectId,
          );
          if (!subject) return null;
          const tone = subjectTones[activity.tone];
          const targetTab =
            activity.category === "deadlines" ? "assignments" : "notes";
          const locked = subject.status !== "open";
          return (
            <PressableCard
              key={activity.id}
              style={styles.activityCard}
              onPress={
                locked
                  ? undefined
                  : () =>
                      router.push(
                        `/student/subject/${activity.subjectId}?tab=${targetTab}`,
                      )
              }
            >
              <View
                style={[
                  styles.activityIcon,
                  { backgroundColor: tone.bg },
                ]}
              >
                <Ionicons
                  name={activityIcons[activity.icon]}
                  size={20}
                  color={tone.fg}
                />
              </View>
              <View style={styles.activityCopy}>
                <Text style={styles.activityTitle}>{activity.title}</Text>
                <Text style={styles.activityMeta}>{activity.subtitle}</Text>
                {subject.status === "locked" ? (
                  <Badge label="Locked" tone="neutral" />
                ) : null}
              </View>
              <Button
                label={locked ? "Locked" : "Open"}
                size="sm"
                disabled={locked}
                onPress={() =>
                  !locked &&
                  router.push(
                    `/student/subject/${activity.subjectId}?tab=${targetTab}`,
                  )
                }
              />
            </PressableCard>
          );
        })}
      </View>

      <Card style={styles.profileStrip}>
        <Avatar initials={student.initials} size={38} variant="dark" />
        <View style={styles.profileCopy}>
          <Text style={styles.profileTitle}>
            {student.name} · {student.form}
          </Text>
          <Text style={styles.profileMeta}>
            <Ionicons
              name={subjectIconMap[continueSubject?.icon ?? "book"]}
              size={11}
              color={colors.muted}
            />{" "}
            {student.directoryId} · {student.email}
          </Text>
        </View>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
  },
  heroText: {
    ...typography.hero,
  },
  heroSubtext: {
    ...typography.muted,
    fontSize: 14,
    marginTop: 5,
  },
  continueCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  continueCopy: {
    flex: 1,
    gap: 2,
  },
  continueTitle: {
    ...typography.cardTitle,
  },
  continueMeta: {
    ...typography.muted,
  },
  list: {
    gap: spacing.sm,
  },
  activityCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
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
  profileStrip: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    borderRadius: radius.md,
  },
  profileCopy: {
    flex: 1,
    gap: 2,
  },
  profileTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.text,
  },
  profileMeta: {
    fontSize: 11.5,
    fontWeight: "500",
    color: colors.muted,
  },
});

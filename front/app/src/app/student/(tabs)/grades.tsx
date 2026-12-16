import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { currentStudent, getSubject } from "@tuition/shared";
import {
  Badge,
  BrandHeader,
  Button,
  Card,
  Notice,
  PageTitle,
  PressableCard,
  Screen,
  SectionHeading,
  SubjectIconTile,
} from "../../../components/ui";
import { colors, radius, spacing, typography } from "../../../theme";

export default function StudentGradesScreen() {
  const router = useRouter();
  const [reportReady, setReportReady] = useState(false);
  const subjects = currentStudent.subjectIds.map(getSubject);

  return (
    <Screen>
      <BrandHeader right="none" />
      <PageTitle
        title="My Grades"
        subtitle={`Fall 2026 Academic Performance • ${currentStudent.name}`}
      />
      <Button
        label={reportReady ? "Report Generated" : "Generate Report"}
        icon="document-text-outline"
        onPress={() => setReportReady(true)}
        style={styles.reportButton}
      />
      {reportReady ? (
        <Notice text="Your Fall 2026 academic report is ready to download." />
      ) : null}

      <View style={styles.metrics}>
        <Card style={styles.metricCard}>
          <Text style={styles.metricLabel}>Overall Average</Text>
          <Text style={styles.metricValue}>
            {currentStudent.overallAverage.toFixed(1)}%
          </Text>
        </Card>
        <Card style={styles.metricCard}>
          <Text style={styles.metricLabel}>Attendance Rate</Text>
          <Text style={styles.metricValue}>
            {currentStudent.attendanceRate.toFixed(1)}%
          </Text>
        </Card>
        <Card style={styles.metricCard}>
          <Text style={styles.metricLabel}>Highest Subject</Text>
          <Text style={styles.metricText}>{currentStudent.highestSubject}</Text>
        </Card>
      </View>

      <SectionHeading title="Subject Breakdown" />
      <View style={styles.list}>
        {subjects.map((subject) => (
          <PressableCard
            key={subject.id}
            onPress={() =>
              router.push(`/student/subject/${subject.id}?tab=grades`)
            }
            style={styles.subjectCard}
          >
            <SubjectIconTile icon={subject.icon} color={subject.color} />
            <View style={styles.subjectCopy}>
              <Text style={styles.subjectTitle}>{subject.displayName}</Text>
              <Text style={styles.subjectMeta}>
                {subject.teacher} • {subject.studentAttendance}% attendance
              </Text>
            </View>
            <View style={styles.gradeBlock}>
              <Text style={styles.gradePercent}>{subject.studentGrade}%</Text>
              <Badge label={subject.studentLetter ?? "–"} tone="neutral" />
            </View>
          </PressableCard>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  reportButton: {
    alignSelf: "flex-start",
  },
  metrics: {
    gap: spacing.sm,
  },
  metricCard: {
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.lg,
    gap: 4,
  },
  metricLabel: {
    ...typography.muted,
    fontSize: 13,
  },
  metricValue: {
    fontSize: 30,
    lineHeight: 35,
    fontWeight: "800",
    letterSpacing: -0.9,
    color: colors.text,
  },
  metricText: {
    fontSize: 21,
    lineHeight: 27,
    fontWeight: "700",
    letterSpacing: -0.4,
    color: colors.text,
  },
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
  gradeBlock: {
    alignItems: "flex-end",
    gap: 4,
    borderRadius: radius.sm,
  },
  gradePercent: {
    fontSize: 19,
    lineHeight: 23,
    fontWeight: "800",
    letterSpacing: -0.4,
    color: colors.text,
  },
});

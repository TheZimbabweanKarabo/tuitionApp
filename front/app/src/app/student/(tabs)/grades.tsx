import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import {
  Badge,
  BrandHeader,
  Button,
  Card,
  EmptyState,
  Notice,
  PageTitle,
  PressableCard,
  Screen,
  SectionHeading,
  SubjectIconTile,
} from "../../../components/ui";
import { useWorkspaceSnapshot } from "../../../context/WorkspaceContext";
import { colors, radius, spacing, typography } from "../../../theme";

export default function StudentGradesScreen() {
  const router = useRouter();
  const snapshot = useWorkspaceSnapshot();
  const [reportReady, setReportReady] = useState(false);
  const student = snapshot.student;
  const term = snapshot.subjects[0]?.term ?? "Current term";

  if (!student) {
    return (
      <Screen>
        <BrandHeader right="none" />
        <EmptyState
          icon="person-outline"
          title="Student profile unavailable"
          message="Your grades could not be loaded for this account."
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <BrandHeader right="none" />
      <PageTitle
        title="My Grades"
        subtitle={`${term} Academic Performance • ${student.name}`}
      />
      <Button
        label={reportReady ? "Report Generated" : "Generate Report"}
        icon="document-text-outline"
        onPress={() => setReportReady(true)}
        style={styles.reportButton}
      />
      {reportReady ? (
        <Notice text={`Your ${term} academic report is ready to download.`} />
      ) : null}

      <View style={styles.metrics}>
        <Card style={styles.metricCard}>
          <Text style={styles.metricLabel}>Overall Average</Text>
          <Text style={styles.metricValue}>
            {student.overallAverage.toFixed(1)}%
          </Text>
        </Card>
        <Card style={styles.metricCard}>
          <Text style={styles.metricLabel}>Attendance Rate</Text>
          <Text style={styles.metricValue}>
            {student.attendanceRate.toFixed(1)}%
          </Text>
        </Card>
        <Card style={styles.metricCard}>
          <Text style={styles.metricLabel}>Highest Subject</Text>
          <Text style={styles.metricText}>{student.highestSubject}</Text>
        </Card>
      </View>

      <SectionHeading title="Subject Breakdown" />
      <View style={styles.list}>
        {snapshot.subjects.map((subject) => (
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
                {subject.teacher} • {subject.studentAttendance ?? 0}% attendance
              </Text>
              {subject.studentTeacherComment ? (
                <Text style={styles.commentText}>
                  <Text style={styles.commentLabel}>Teacher comment: </Text>
                  {subject.studentTeacherComment}
                </Text>
              ) : null}
            </View>
            <View style={styles.gradeBlock}>
              <Text style={styles.gradePercent}>
                {subject.studentGrade != null ? `${subject.studentGrade}%` : "–"}
              </Text>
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
  commentText: {
    marginTop: 6,
    fontSize: 12.5,
    lineHeight: 18,
    color: "#4b5565",
  },
  commentLabel: {
    fontWeight: "700",
    color: colors.text,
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

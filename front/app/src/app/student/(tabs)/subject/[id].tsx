import Ionicons from "@expo/vector-icons/Ionicons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import type { AssignmentItem, StudentAssessment } from "@tuition/shared";
import {
  Badge,
  Button,
  Card,
  DetailHeader,
  EmptyState,
  FilterChips,
  Notice,
  Screen,
  SectionHeading,
  SubjectIconTile,
} from "../../../../components/ui";
import { UnderlineTabs } from "../../../../components/UnderlineTabs";
import { useWorkspaceSnapshot } from "../../../../context/WorkspaceContext";
import { useGoBack } from "../../../../lib/navigation";
import {
  colors,
  radius,
  spacing,
  subjectTones,
  typography,
} from "../../../../theme";

const TABS = ["Notes", "Assignments", "Grades", "Attendance"] as const;
type SubjectTab = (typeof TABS)[number];

function parseTab(value?: string): SubjectTab {
  const normalized = (value ?? "").toLowerCase();
  const match = TABS.find((tab) => tab.toLowerCase() === normalized);
  return match ?? "Notes";
}

const assignmentStatusMeta: Record<
  AssignmentItem["status"],
  { label: string; tone: "success" | "warning" | "danger"; filter: string }
> = {
  pending: { label: "Pending", tone: "warning", filter: "Pending" },
  submitted: { label: "Submitted", tone: "success", filter: "Submitted" },
  "past-due": { label: "Past Due", tone: "danger", filter: "Past Due" },
};

const assessmentIcon: Record<StudentAssessment["category"], keyof typeof Ionicons.glyphMap> = {
  exam: "grid-outline",
  assignment: "checkbox-outline",
  quiz: "help-circle-outline",
  diagnostic: "stats-chart-outline",
};

export default function StudentSubjectScreen() {
  const router = useRouter();
  const snapshot = useWorkspaceSnapshot();
  const params = useLocalSearchParams<{ id: string; tab?: string }>();
  const subject = snapshot.subjects.find(
    (item) => item.id === String(params.id),
  );
  const goBack = useGoBack("/student/subjects");

  const [tab, setTab] = useState<SubjectTab>(parseTab(params.tab));
  const [assignmentFilter, setAssignmentFilter] = useState("All");
  const [gradeFilter, setGradeFilter] = useState("All");
  const [downloadedId, setDownloadedId] = useState<string | null>(null);

  useEffect(() => {
    if (params.tab) setTab(parseTab(params.tab));
  }, [params.tab]);

  if (!subject) {
    return (
      <Screen>
        <DetailHeader
          title="Subject unavailable"
          subtitle="This subject could not be found for your account."
          onBack={goBack}
        />
        <EmptyState
          icon="book-outline"
          title="Subject not found"
          message="Choose a subject from your enrolled schedule."
        />
      </Screen>
    );
  }

  const notes = snapshot.notesBySubject[subject.id] ?? [];
  const assignments = (snapshot.assignmentsBySubject[subject.id] ?? []).filter(
    (item) => {
      if (assignmentFilter === "All") return true;
      return assignmentStatusMeta[item.status].filter === assignmentFilter;
    },
  );
  const assessments = (
    snapshot.studentAssessmentsBySubject[subject.id] ?? []
  ).filter((assessment) => {
    if (gradeFilter === "Exams") return assessment.category === "exam";
    if (gradeFilter === "Quizzes") return assessment.category === "quiz";
    return true;
  });
  const sessions = snapshot.attendanceBySubject[subject.id] ?? [];
  const attendanceSummary = snapshot.attendanceSummaryBySubject[subject.id];
  const studentName = snapshot.student?.name ?? snapshot.account.fullName;

  const subtitle =
    tab === "Notes"
      ? `${subject.term} • ${subject.teacher}`
      : `${studentName} • ${subject.teacher} • ${subject.term}`;

  return (
    <Screen>
      <DetailHeader
        title={subject.displayName}
        subtitle={subtitle}
        onBack={goBack}
        right={<Badge label={subject.status === "locked" ? "Locked" : tab} tone="neutral" />}
      />
      <UnderlineTabs
        tabs={[...TABS]}
        value={tab}
        onChange={(next) => setTab(next as SubjectTab)}
      />

      {subject.status === "locked" ? (
        <Notice
          text="Student access is paused while your teacher updates this subject."
          tone="neutral"
        />
      ) : null}

      {tab === "Notes" ? (
        <View style={styles.list}>
          {notes.length ? (
            notes.map((note) => (
              <Card key={note.id} style={styles.noteCard}>
                <View style={[styles.noteIcon, { backgroundColor: subjectTones.indigo.bg }]}>
                  <Ionicons
                    name="document-text-outline"
                    size={20}
                    color={subjectTones.indigo.fg}
                  />
                </View>
                <View style={styles.noteCopy}>
                  <Text style={styles.noteTitle}>{note.title}</Text>
                  <Text style={styles.noteMeta}>
                    {note.fileType} • {note.size} • Uploaded {note.uploadedLabel}
                  </Text>
                </View>
                <Button
                  label={downloadedId === note.id ? "Saved" : "Download"}
                  size="sm"
                  icon={downloadedId === note.id ? "checkmark" : "download-outline"}
                  onPress={() => setDownloadedId(note.id)}
                />
              </Card>
            ))
          ) : (
            <EmptyState
              icon="document-text-outline"
              title="No notes yet"
              message="Your teacher hasn't uploaded notes for this subject yet."
            />
          )}
          {downloadedId ? (
            <Notice text="The note was saved to your device for offline review." />
          ) : null}
        </View>
      ) : null}

      {tab === "Assignments" ? (
        <View style={styles.stack}>
          <FilterChips
            options={["All", "Pending", "Submitted", "Past Due"]}
            value={assignmentFilter}
            onChange={setAssignmentFilter}
          />
          <View style={styles.list}>
            {assignments.length ? (
              assignments.map((assignment) => {
                const meta = assignmentStatusMeta[assignment.status];
                return (
                  <Card key={assignment.id} style={styles.assignmentCard}>
                    <SubjectIconTile
                      icon={subject.icon}
                      color={subject.color}
                    />
                    <View style={styles.assignmentCopy}>
                      <Text style={styles.assignmentTitle}>
                        {assignment.title}
                      </Text>
                      <Text style={styles.assignmentMeta}>
                        {assignment.submittedLabel ?? assignment.dueLabel} •{" "}
                        {assignment.points} pts
                      </Text>
                      <Badge label={meta.label} tone={meta.tone} />
                    </View>
                    <Button
                      label={assignment.actionLabel}
                      size="sm"
                      variant={
                        assignment.actionLabel === "Open"
                          ? "primary"
                          : "secondary"
                      }
                      onPress={() =>
                        router.push(`/student/assignment/${assignment.id}`)
                      }
                    />
                  </Card>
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
        </View>
      ) : null}

      {tab === "Grades" ? (
        <View style={styles.stack}>
          <SectionHeading title="Assessment Breakdown" />
          <FilterChips
            options={["All", "Exams", "Quizzes"]}
            value={gradeFilter}
            onChange={setGradeFilter}
          />
          <View style={styles.list}>
            {assessments.length ? (
              assessments.map((assessment) => (
                <Card key={assessment.id} style={styles.assessmentCard}>
                  <View
                    style={[
                      styles.assessmentIcon,
                      { backgroundColor: subjectTones.indigo.bg },
                    ]}
                  >
                    <Ionicons
                      name={assessmentIcon[assessment.category]}
                      size={20}
                      color={subjectTones.indigo.fg}
                    />
                  </View>
                  <View style={styles.assessmentCopy}>
                    <Text style={styles.assessmentTitle}>
                      {assessment.title}
                    </Text>
                    <Text style={styles.assessmentMeta}>
                      {assessment.weightPercent}% weight •{" "}
                      {assessment.gradedLabel}
                    </Text>
                  </View>
                  <View style={styles.assessmentScore}>
                    <Text style={styles.scoreText}>
                      {assessment.score} / {assessment.maxScore}
                    </Text>
                    <Badge
                      label={`${assessment.percent}%`}
                      tone={assessment.percent >= 90 ? "success" : "neutral"}
                    />
                  </View>
                </Card>
              ))
            ) : (
              <EmptyState
                icon="ribbon-outline"
                title="No assessments"
                message="No graded work matches this filter yet."
              />
            )}
          </View>
        </View>
      ) : null}

      {tab === "Attendance" ? (
        <View style={styles.stack}>
          <View style={styles.attendanceSummary}>
            <View style={styles.attendanceCopy}>
              <Text style={styles.attendanceTitle}>Overall Attendance</Text>
              <Text style={styles.attendanceMeta}>
                {attendanceSummary
                  ? `${attendanceSummary.attendedSessions} of ${attendanceSummary.totalSessions} sessions attended`
                  : "No sessions recorded yet"}
              </Text>
            </View>
            <Text style={styles.attendancePercent}>
              {attendanceSummary?.percent ?? subject.studentAttendance ?? 0}%
            </Text>
          </View>
          <SectionHeading title="Session Log" />
          <View style={styles.list}>
            {sessions.length ? (
              sessions.map((session) => (
                <Card key={session.id} style={styles.sessionCard}>
                  <View style={styles.sessionCopy}>
                    <Text style={styles.sessionTitle}>
                      Session {session.sessionNumber} • {session.topic}
                    </Text>
                    <Text style={styles.sessionMeta}>{session.dateLabel}</Text>
                  </View>
                  <Badge
                    label={session.status}
                    tone={
                      session.status === "Present"
                        ? "success"
                        : session.status === "Late"
                          ? "warning"
                          : "danger"
                    }
                  />
                </Card>
              ))
            ) : (
              <EmptyState
                icon="calendar-outline"
                title="No attendance yet"
                message="Attendance sessions will appear here once your teacher records them."
              />
            )}
          </View>
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: spacing.md,
  },
  list: {
    gap: spacing.sm,
  },
  noteCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  noteIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  noteCopy: {
    flex: 1,
    gap: 3,
  },
  noteTitle: {
    ...typography.cardTitle,
  },
  noteMeta: {
    ...typography.muted,
    fontSize: 12,
  },
  assignmentCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  assignmentCopy: {
    flex: 1,
    alignItems: "flex-start",
    gap: 3,
  },
  assignmentTitle: {
    ...typography.cardTitle,
  },
  assignmentMeta: {
    ...typography.muted,
    fontSize: 12.5,
  },
  assessmentCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  assessmentIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  assessmentCopy: {
    flex: 1,
    gap: 3,
  },
  assessmentTitle: {
    ...typography.cardTitle,
  },
  assessmentMeta: {
    ...typography.muted,
    fontSize: 12,
  },
  assessmentScore: {
    alignItems: "flex-end",
    gap: 5,
  },
  scoreText: {
    fontSize: 16,
    fontWeight: "800",
    color: colors.text,
    letterSpacing: -0.2,
  },
  attendanceSummary: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  attendanceCopy: {
    flex: 1,
    gap: 4,
  },
  attendanceTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.text,
  },
  attendanceMeta: {
    ...typography.muted,
  },
  attendancePercent: {
    fontSize: 32,
    lineHeight: 36,
    fontWeight: "800",
    letterSpacing: -1,
    color: colors.text,
  },
  sessionCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  sessionCopy: {
    flex: 1,
    gap: 3,
  },
  sessionTitle: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "700",
    color: colors.text,
  },
  sessionMeta: {
    ...typography.muted,
    fontSize: 12.5,
  },
});

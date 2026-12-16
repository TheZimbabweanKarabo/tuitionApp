import Ionicons from "@expo/vector-icons/Ionicons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import {
  getRosterStudent,
  getSubject,
  letterForScore,
  mathClassRoster,
  teacherAssessments,
  teacherAttendanceRoster,
  teacherMaterials,
} from "@tuition/shared";
import {
  Avatar,
  Badge,
  Button,
  Card,
  DetailHeader,
  EmptyState,
  FilterChips,
  Notice,
  RoundIconButton,
  Screen,
  SectionHeading,
  SubjectIconTile,
  Toggle,
} from "../../../../components/ui";
import { UnderlineTabs } from "../../../../components/UnderlineTabs";
import { useGoBack } from "../../../../lib/navigation";
import {
  colors,
  radius,
  spacing,
  subjectTones,
  typography,
} from "../../../../theme";

const TABS = ["Content", "Grades", "Attendance"] as const;
type TeacherTab = (typeof TABS)[number];

function parseTab(value?: string): TeacherTab {
  const normalized = (value ?? "").toLowerCase();
  return TABS.find((tab) => tab.toLowerCase() === normalized) ?? "Content";
}

const attendanceStatuses = ["Present", "Late", "Absent"] as const;
type AttendanceStatus = (typeof attendanceStatuses)[number];

export default function TeacherSubjectScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string; tab?: string }>();
  const subject = getSubject(String(params.id));
  const goBack = useGoBack("/teacher/subjects");

  const [tab, setTab] = useState<TeacherTab>(parseTab(params.tab));
  const [accessOpen, setAccessOpen] = useState(subject.status === "open");
  const [selectedAssessmentId, setSelectedAssessmentId] = useState(
    teacherAssessments.find((item) => item.subjectId === subject.id)?.id ?? "",
  );
  const [attendance, setAttendance] = useState<
    Record<string, AttendanceStatus>
  >(
    Object.fromEntries(
      teacherAttendanceRoster.map((entry) => [entry.studentId, entry.status]),
    ),
  );
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (params.tab) setTab(parseTab(params.tab));
  }, [params.tab]);

  const assessments = teacherAssessments.filter(
    (item) => item.subjectId === subject.id,
  );
  const selectedAssessment =
    assessments.find((item) => item.id === selectedAssessmentId) ??
    assessments[0];

  const presentCount =
    19 +
    teacherAttendanceRoster.filter(
      (entry) => attendance[entry.studentId] === "Present",
    ).length;
  const lateCount = teacherAttendanceRoster.filter(
    (entry) => attendance[entry.studentId] === "Late",
  ).length;
  const absentCount = teacherAttendanceRoster.filter(
    (entry) => attendance[entry.studentId] === "Absent",
  ).length;

  const cycleAttendance = (studentId: string) => {
    setAttendance((prev) => {
      const current = prev[studentId] ?? "Present";
      const next =
        attendanceStatuses[
          (attendanceStatuses.indexOf(current) + 1) %
            attendanceStatuses.length
        ];
      return { ...prev, [studentId]: next };
    });
    setNotice(null);
  };

  const openPlusAction = () => {
    if (tab === "Grades") {
      router.push(`/teacher/grade-select/${subject.id}`);
      return;
    }
    if (tab === "Content") {
      router.push(`/teacher/upload/${subject.id}/notes`);
      return;
    }
    setNotice("New attendance session ready for Dec 11, 2026.");
  };

  return (
    <Screen>
      <DetailHeader
        title={subject.displayName}
        subtitle={`${subject.term} • ${subject.studentsCount} Enrolled Students`}
        onBack={goBack}
        right={<Badge label={tab} tone="neutral" />}
      />
      <UnderlineTabs
        tabs={[...TABS]}
        value={tab}
        onChange={(next) => setTab(next as TeacherTab)}
      />
      {notice ? <Notice text={notice} /> : null}

      {tab === "Content" ? (
        <View style={styles.stack}>
          <View style={styles.accessPill}>
            <Text style={styles.accessPillText}>
              Student Access {accessOpen ? "Open" : "Closed"}
            </Text>
            <Toggle
              value={accessOpen}
              onChange={(value) => {
                setAccessOpen(value);
                setNotice(
                  `Student access ${value ? "opened" : "closed"} for ${subject.displayName}.`,
                );
              }}
            />
          </View>

          <View style={styles.statsList}>
            <Card style={styles.statCard}>
              <Text style={styles.statNumber}>{subject.studentsCount}</Text>
              <Text style={styles.statLabel}>Enrolled Students</Text>
            </Card>
            <Card style={styles.statCard}>
              <Text style={styles.statNumber}>
                {subject.classAverage.toFixed(1)}%
              </Text>
              <Text style={styles.statLabel}>Class Average Grade</Text>
            </Card>
            <Card style={styles.statCard}>
              <Text style={styles.statNumber}>
                {subject.assessmentsCount}
              </Text>
              <Text style={styles.statLabel}>Total Assessments</Text>
            </Card>
          </View>

          <SectionHeading title="Subject Materials & Updates" />
          <View style={styles.list}>
            {subject.id === "math-a" ? (
              teacherMaterials.map((material) => {
                const tone = subjectTones[material.tone];
                const icon =
                  material.type === "notes"
                    ? "document-text-outline"
                    : material.type === "assignment"
                      ? "clipboard-outline"
                      : "megaphone-outline";
                const onPress = () => {
                  if (material.type === "assignment" && material.assignmentId) {
                    router.push(
                      `/teacher/submissions/${subject.id}/${material.assignmentId}`,
                    );
                  } else if (material.type === "announcement") {
                    router.push(`/teacher/upload/${subject.id}/announcement`);
                  } else {
                    router.push(`/teacher/upload/${subject.id}/notes`);
                  }
                };
                return (
                  <Card key={material.id} style={styles.materialCard}>
                    <View
                      style={[
                        styles.materialIcon,
                        { backgroundColor: tone.bg },
                      ]}
                    >
                      <Ionicons name={icon} size={20} color={tone.fg} />
                    </View>
                    <View style={styles.materialCopy}>
                      <Text style={styles.materialTitle}>{material.title}</Text>
                      <Text style={styles.materialMeta}>{material.meta}</Text>
                    </View>
                    <Button
                      label={material.actionLabel}
                      size="sm"
                      variant={
                        material.actionLabel === "Review"
                          ? "primary"
                          : "secondary"
                      }
                      onPress={onPress}
                    />
                  </Card>
                );
              })
            ) : (
              <EmptyState
                icon="documents-outline"
                title="No materials yet"
                message="Upload notes, assignments, or announcements for this subject."
              />
            )}
          </View>
        </View>
      ) : null}

      {tab === "Grades" ? (
        <View style={styles.stack}>
          <Button
            label="Edit Grades"
            icon="pencil-outline"
            onPress={() => router.push(`/teacher/grade-select/${subject.id}`)}
            style={styles.selfStart}
          />

          {selectedAssessment ? (
            <>
              <View style={styles.assessmentRow}>
                <Text style={styles.assessmentLabel}>Assessment</Text>
                <FilterChips
                  options={assessments.map(
                    (item) => `${item.title} (${item.maxScore} pts)`,
                  )}
                  value={`${selectedAssessment.title} (${selectedAssessment.maxScore} pts)`}
                  onChange={(value) => {
                    const found = assessments.find(
                      (item) => `${item.title} (${item.maxScore} pts)` === value,
                    );
                    if (found) setSelectedAssessmentId(found.id);
                  }}
                />
              </View>
              <Badge
                label={`Class Average: ${selectedAssessment.classAverage.toFixed(1)}%`}
                tone="neutral"
              />
              <View style={styles.list}>
                {mathClassRoster.map((student) => {
                  const score =
                    selectedAssessment.scores[student.id] ?? null;
                  const letter =
                    score === null
                      ? null
                      : letterForScore(score, selectedAssessment.maxScore);
                  return (
                    <Card key={student.id} style={styles.rosterCard}>
                      <Avatar initials={student.initials} />
                      <View style={styles.rosterCopy}>
                        <Text style={styles.rosterName}>{student.name}</Text>
                        <Text style={styles.rosterMeta}>
                          ID #{student.directoryId}
                        </Text>
                      </View>
                      <View style={styles.scoreBlock}>
                        <Text style={styles.scoreText}>
                          {score === null ? "–" : score} /{" "}
                          {selectedAssessment.maxScore}
                        </Text>
                        <Badge
                          label={letter ?? "Not graded"}
                          tone={letter?.startsWith("A") ? "success" : "neutral"}
                        />
                      </View>
                    </Card>
                  );
                })}
              </View>
            </>
          ) : (
            <EmptyState
              icon="create-outline"
              title="No assessments yet"
              message="Create your first assessment to start entering grades."
            />
          )}
        </View>
      ) : null}

      {tab === "Attendance" ? (
        <View style={styles.stack}>
          <Button
            label="Save Attendance"
            icon="checkmark-outline"
            onPress={() => setNotice("Attendance saved for Session 18.")}
            style={styles.selfStart}
          />
          <View style={styles.sessionHeader}>
            <Text style={styles.sessionHeading}>Session 18 • Dec 9, 2026</Text>
            <Text style={styles.sessionHint}>
              Tap a status to cycle Present, Late, and Absent.
            </Text>
          </View>
          <View style={styles.summaryBadges}>
            <Badge label={`${presentCount} Present`} tone="success" />
            <Badge label={`${lateCount} Late`} tone="warning" />
            <Badge label={`${absentCount} Absent`} tone="danger" />
          </View>
          <View style={styles.list}>
            {teacherAttendanceRoster.map((entry) => {
              const student = getRosterStudent(entry.studentId);
              const status = attendance[entry.studentId] ?? entry.status;
              return (
                <Card key={entry.studentId} style={styles.rosterCard}>
                  <Avatar initials={student.initials} />
                  <View style={styles.rosterCopy}>
                    <Text style={styles.rosterName}>{student.name}</Text>
                    <Text style={styles.rosterMeta}>
                      {entry.overallPercent}% overall ({entry.attendedLabel})
                    </Text>
                  </View>
                  <Pressable onPress={() => cycleAttendance(entry.studentId)}>
                    <Badge
                      label={status}
                      tone={
                        status === "Present"
                          ? "success"
                          : status === "Late"
                            ? "warning"
                            : "danger"
                      }
                    />
                  </Pressable>
                </Card>
              );
            })}
          </View>
        </View>
      ) : null}

      <View style={styles.plusWrap}>
        <RoundIconButton
          icon="add"
          variant="dark"
          size={52}
          onPress={openPlusAction}
          accessibilityLabel="Add item"
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: spacing.md,
  },
  selfStart: {
    alignSelf: "flex-start",
  },
  accessPill: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    alignSelf: "flex-start",
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    paddingLeft: spacing.md,
    paddingRight: 6,
    paddingVertical: 6,
    minWidth: 238,
  },
  accessPillText: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.text,
  },
  statsList: {
    gap: spacing.sm,
  },
  statCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.md,
  },
  statNumber: {
    fontSize: 28,
    lineHeight: 32,
    fontWeight: "800",
    letterSpacing: -0.7,
    color: colors.text,
    minWidth: 78,
  },
  statLabel: {
    ...typography.muted,
    flex: 1,
    fontSize: 13,
  },
  list: {
    gap: spacing.sm,
  },
  materialCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  materialIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  materialCopy: {
    flex: 1,
    gap: 3,
  },
  materialTitle: {
    ...typography.cardTitle,
  },
  materialMeta: {
    ...typography.muted,
    fontSize: 12,
  },
  assessmentRow: {
    gap: spacing.xs,
  },
  assessmentLabel: {
    ...typography.small,
  },
  rosterCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  rosterCopy: {
    flex: 1,
    gap: 2,
  },
  rosterName: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.text,
  },
  rosterMeta: {
    ...typography.muted,
    fontSize: 12,
  },
  scoreBlock: {
    alignItems: "flex-end",
    gap: 4,
  },
  scoreText: {
    fontSize: 15,
    fontWeight: "800",
    color: colors.text,
  },
  sessionHeader: {
    gap: 2,
  },
  sessionHeading: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.text,
  },
  sessionHint: {
    ...typography.muted,
    fontSize: 12,
  },
  summaryBadges: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
  },
  plusWrap: {
    alignItems: "flex-end",
    marginTop: -spacing.xs,
    marginBottom: spacing.sm,
  },
});

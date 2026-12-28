import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import {
  Avatar,
  Button,
  Card,
  DetailHeader,
  EmptyState,
  Notice,
  RoundIconButton,
  Screen,
  SearchField,
} from "../../../../../components/ui";
import { useAuth } from "../../../../../context/AuthContext";
import {
  useWorkspace,
  useWorkspaceSnapshot,
} from "../../../../../context/WorkspaceContext";
import { useGoBack } from "../../../../../lib/navigation";
import { colors, spacing, typography } from "../../../../../theme";

function asString(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

export default function TeacherGradeEntryScreen() {
  const params = useLocalSearchParams<{
    subjectId: string;
    assessmentId: string;
  }>();
  const snapshot = useWorkspaceSnapshot();
  const { activeAccount, request } = useAuth();
  const { reload } = useWorkspace();
  const subjectId = asString(params.subjectId);
  const assessmentId = asString(params.assessmentId);
  const subject = snapshot.subjects.find((item) => item.id === subjectId);
  const assessment = snapshot.teacherAssessments.find(
    (item) => item.id === assessmentId && item.subjectId === subjectId,
  );
  const roster = subject
    ? (snapshot.studentRosterBySubject[subject.id] ?? [])
    : [];
  const enrollments = subject
    ? (snapshot.enrollmentsBySubject[subject.id] ?? [])
    : [];
  const goBack = useGoBack(
    subject ? `/teacher/grade-select/${subject.id}` : "/teacher/subjects",
  );

  const initialScores: Record<string, number | null> = Object.fromEntries(
    roster.map((student) => [
      student.id,
      assessment?.scores[student.id] ?? null,
    ]),
  );

  const [scores, setScores] =
    useState<Record<string, number | null>>(initialScores);
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState<{
    text: string;
    tone: "success" | "neutral";
  } | null>(null);
  const [saving, setSaving] = useState(false);

  if (!subject || !assessment) {
    return (
      <Screen keyboardAware>
        <DetailHeader
          title="Assessment unavailable"
          subtitle="This assessment could not be found for your account."
          onBack={goBack}
        />
        <EmptyState
          icon="search-outline"
          title="Assessment not found"
          message="Choose a subject and assessment from the grading queue."
        />
      </Screen>
    );
  }

  const maxScore = assessment.maxScore;
  const filteredRoster = roster.filter((student) =>
    `${student.name} ${student.directoryId}`
      .toLowerCase()
      .includes(query.toLowerCase()),
  );

  const updateScore = (studentId: string, next: number) => {
    const clamped = Math.max(0, Math.min(maxScore, next));
    setScores((prev) => ({ ...prev, [studentId]: clamped }));
    setNotice(null);
  };

  const saveGrades = async () => {
    if (!activeAccount || saving) return;
    setSaving(true);
    setNotice(null);
    try {
      const payload = roster
        .map((student) => {
          const enrollment = enrollments.find(
            (item) => item.studentId === student.id,
          );
          if (!enrollment) return null;
          return {
            enrollmentId: enrollment.id,
            score: scores[student.id] ?? null,
          };
        })
        .filter(
          (
            row,
          ): row is { enrollmentId: string; score: number | null } =>
            row !== null,
        );
      await request(
        activeAccount.user.id,
        `/assessments/${assessment.id}/scores`,
        { method: "PUT", body: { scores: payload } },
      );
      await reload();
      setNotice({
        text: `Grades saved for ${assessment.title}.`,
        tone: "success",
      });
    } catch (error) {
      setNotice({
        text: error instanceof Error ? error.message : "Could not save grades.",
        tone: "neutral",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen keyboardAware>
      <DetailHeader
        title={assessment.title}
        subtitle={`${subject.displayName} • ${maxScore} pts max`}
        onBack={goBack}
      />

      <Button
        label="Undo"
        icon="arrow-undo-outline"
        variant="secondary"
        size="sm"
        onPress={() => {
          setScores(initialScores);
          setNotice({ text: "Score changes undone.", tone: "success" });
        }}
        style={styles.selfStart}
      />
      <SearchField
        value={query}
        onChangeText={setQuery}
        placeholder="Search students by name or ID..."
      />

      <View style={styles.list}>
        {filteredRoster.length ? (
          filteredRoster.map((student) => {
            const score = scores[student.id] ?? null;
            return (
              <Card key={student.id} style={styles.card}>
                <Avatar initials={student.initials} />
                <View style={styles.copy}>
                  <Text style={styles.name}>{student.name}</Text>
                  <Text style={styles.meta}>ID #{student.directoryId}</Text>
                </View>
                <View style={styles.stepper}>
                  <RoundIconButton
                    icon="remove"
                    size={34}
                    variant="surface"
                    onPress={() =>
                      updateScore(student.id, (score ?? 0) - 1)
                    }
                    accessibilityLabel={`Decrease ${student.name} score`}
                  />
                  <TextInput
                    value={score === null ? "" : String(score)}
                    onChangeText={(text) => {
                      const digits = text.replace(/[^0-9]/g, "");
                      if (!digits) {
                        setScores((prev) => ({
                          ...prev,
                          [student.id]: null,
                        }));
                        return;
                      }
                      updateScore(student.id, Number(digits));
                    }}
                    keyboardType="number-pad"
                    style={styles.scoreInput}
                    placeholder="–"
                    placeholderTextColor={colors.mutedLight}
                  />
                  <RoundIconButton
                    icon="add"
                    size={34}
                    variant="surface"
                    onPress={() =>
                      updateScore(student.id, (score ?? 0) + 1)
                    }
                    accessibilityLabel={`Increase ${student.name} score`}
                  />
                </View>
              </Card>
            );
          })
        ) : (
          <EmptyState
            icon="search-outline"
            title="No students found"
            message="Try another name or directory ID."
          />
        )}
      </View>

      {notice ? <Notice text={notice.text} tone={notice.tone} /> : null}
      <Button
        label={saving ? "Saving…" : "Save Grades"}
        size="lg"
        disabled={saving || roster.length === 0}
        onPress={() => void saveGrades()}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  selfStart: {
    alignSelf: "flex-start",
  },
  list: {
    gap: spacing.sm,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
  },
  copy: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.text,
  },
  meta: {
    ...typography.muted,
    fontSize: 12,
  },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  scoreInput: {
    width: 46,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.border,
    textAlign: "center",
    fontSize: 14,
    fontWeight: "800",
    color: colors.text,
    paddingVertical: 0,
  },
});

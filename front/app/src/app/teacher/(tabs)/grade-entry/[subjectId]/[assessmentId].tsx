import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import {
  getSubject,
  mathClassRoster,
  teacherAssessments,
} from "@tuition/shared";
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
    name?: string;
    max?: string;
  }>();
  const subject = getSubject(asString(params.subjectId));
  const assessmentId = asString(params.assessmentId);
  const assessment = teacherAssessments.find(
    (item) => item.id === assessmentId,
  );
  const customName = asString(params.name);
  const customMax = Number(asString(params.max)) || 100;
  const title =
    assessment?.title ??
    (customName || "New Assessment");
  const maxScore = assessment?.maxScore ?? customMax;
  const goBack = useGoBack(`/teacher/grade-select/${subject.id}`);

  const initialScores: Record<string, number | null> = assessment
    ? { ...assessment.scores }
    : Object.fromEntries(mathClassRoster.map((student) => [student.id, null]));

  const [scores, setScores] = useState<Record<string, number | null>>(initialScores);
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const roster = mathClassRoster.filter((student) =>
    `${student.name} ${student.directoryId}`
      .toLowerCase()
      .includes(query.toLowerCase()),
  );

  const updateScore = (studentId: string, next: number) => {
    const clamped = Math.max(0, Math.min(maxScore, next));
    setScores((prev) => ({ ...prev, [studentId]: clamped }));
    setNotice(null);
  };

  return (
    <Screen>
      <DetailHeader
        title={title}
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
          setNotice("Score changes undone.");
        }}
        style={styles.selfStart}
      />
      <SearchField
        value={query}
        onChangeText={setQuery}
        placeholder="Search students by name or ID..."
      />

      <View style={styles.list}>
        {roster.length ? (
          roster.map((student) => {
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

      {notice ? <Notice text={notice} /> : null}
      <Button
        label="Save Grades"
        size="lg"
        onPress={() => setNotice(`Grades saved for ${title}.`)}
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

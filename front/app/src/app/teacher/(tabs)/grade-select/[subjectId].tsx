import Ionicons from "@expo/vector-icons/Ionicons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import {
  Button,
  Card,
  DetailHeader,
  EmptyState,
  Field,
  Notice,
  Screen,
  SectionHeading,
  SubjectIconTile,
} from "../../../../components/ui";
import { useAuth } from "../../../../context/AuthContext";
import {
  useWorkspace,
  useWorkspaceSnapshot,
} from "../../../../context/WorkspaceContext";
import { useGoBack } from "../../../../lib/navigation";
import { colors, spacing, typography } from "../../../../theme";

const assessmentIcons: Record<string, keyof typeof Ionicons.glyphMap> = {
  exam: "clipboard-outline",
  quiz: "help-circle-outline",
  assignment: "document-text-outline",
};

export default function TeacherGradeSelectScreen() {
  const router = useRouter();
  const snapshot = useWorkspaceSnapshot();
  const { activeAccount, request } = useAuth();
  const { reload } = useWorkspace();
  const params = useLocalSearchParams<{ subjectId: string }>();
  const subject = snapshot.subjects.find(
    (item) => item.id === String(params.subjectId),
  );
  const goBack = useGoBack(
    subject
      ? `/teacher/subject/${subject.id}?tab=grades`
      : "/teacher/subjects",
  );

  const [name, setName] = useState("");
  const [maxPoints, setMaxPoints] = useState("100");
  const [notice, setNotice] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  if (!subject) {
    return (
      <Screen>
        <DetailHeader
          title="Subject unavailable"
          subtitle="This subject instance was not found for your account."
          onBack={goBack}
        />
        <EmptyState
          icon="clipboard-outline"
          title="Subject not found"
          message="Choose a subject from your teaching schedule."
        />
      </Screen>
    );
  }

  const assessments = snapshot.teacherAssessments.filter(
    (item) => item.subjectId === subject.id,
  );

  const createAndGrade = async () => {
    if (!activeAccount || creating) return;
    if (!name.trim()) {
      setNotice("Enter an assessment name to continue.");
      return;
    }
    setCreating(true);
    setNotice(null);
    try {
      const maxScore = Math.max(1, Math.round(Number(maxPoints) || 100));
      const created = await request<{ assessment: { id: string } }>(
        activeAccount.user.id,
        `/instances/${subject.id}/assessments`,
        {
          method: "POST",
          body: { type: "quiz", title: name.trim(), maxScore },
        },
      );
      await reload();
      setName("");
      setMaxPoints("100");
      router.push(
        `/teacher/grade-entry/${subject.id}/${created.assessment.id}`,
      );
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "Could not create the assessment.",
      );
    } finally {
      setCreating(false);
    }
  };

  return (
    <Screen>
      <DetailHeader
        title="Edit Grades"
        subtitle={`${subject.displayName} • Choose or create an assessment`}
        onBack={goBack}
      />

      <Card style={styles.newCard}>
        <View style={styles.newHeader}>
          <View style={styles.newIcon}>
            <Ionicons
              name="create-outline"
              size={19}
              color={colors.text}
            />
          </View>
          <Text style={styles.newTitle}>New Assessment</Text>
        </View>
        <Field
          label="Assessment Name"
          value={name}
          onChangeText={setName}
          placeholder="e.g., Quiz 4: Integrals"
        />
        <Field
          label="Max Points"
          value={maxPoints}
          onChangeText={setMaxPoints}
          placeholder="100"
          keyboardType="number-pad"
        />
        <Button
          label={creating ? "Creating…" : "Create & Grade"}
          size="lg"
          disabled={creating}
          onPress={() => void createAndGrade()}
        />
      </Card>
      {notice ? <Notice text={notice} tone="neutral" /> : null}

      <SectionHeading
        title="Existing Assessments"
        meta={`${assessments.length} assessments`}
      />
      <View style={styles.list}>
        {assessments.length ? (
          assessments.map((assessment) => (
            <Card key={assessment.id} style={styles.assessmentCard}>
              <View style={styles.assessmentIconWrap}>
                <Ionicons
                  name={assessmentIcons[assessment.kind] ?? "document-text-outline"}
                  size={20}
                  color={colors.text}
                />
              </View>
              <View style={styles.assessmentCopy}>
                <Text style={styles.assessmentTitle}>{assessment.title}</Text>
                <Text style={styles.assessmentMeta}>
                  {assessment.maxScore} pts • {assessment.gradedCount}/
                  {assessment.totalCount} graded
                </Text>
              </View>
              <Button
                label="Select"
                size="sm"
                onPress={() =>
                  router.push(
                    `/teacher/grade-entry/${subject.id}/${assessment.id}`,
                  )
                }
              />
            </Card>
          ))
        ) : (
          <EmptyState
            icon="clipboard-outline"
            title="No assessments yet"
            message="Use the form above to create the first assessment for this subject."
          />
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  newCard: {
    gap: spacing.md,
  },
  newHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  newIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: colors.paper,
    alignItems: "center",
    justifyContent: "center",
  },
  newTitle: {
    ...typography.section,
    fontSize: 19,
  },
  list: {
    gap: spacing.sm,
  },
  assessmentCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  assessmentIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.paper,
    alignItems: "center",
    justifyContent: "center",
  },
  assessmentCopy: {
    flex: 1,
    gap: 2,
  },
  assessmentTitle: {
    ...typography.cardTitle,
  },
  assessmentMeta: {
    ...typography.muted,
    fontSize: 12,
  },
});

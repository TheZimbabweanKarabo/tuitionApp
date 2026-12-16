import Ionicons from "@expo/vector-icons/Ionicons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { getSubject, teacherAssessments } from "@tuition/shared";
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
import { useGoBack } from "../../../../lib/navigation";
import { colors, spacing, typography } from "../../../../theme";

const assessmentIcons: Record<string, keyof typeof Ionicons.glyphMap> = {
  exam: "clipboard-outline",
  quiz: "help-circle-outline",
  assignment: "document-text-outline",
};

export default function TeacherGradeSelectScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ subjectId: string }>();
  const subject = getSubject(String(params.subjectId));
  const goBack = useGoBack(`/teacher/subject/${subject.id}?tab=grades`);

  const [name, setName] = useState("");
  const [maxPoints, setMaxPoints] = useState("100");
  const [notice, setNotice] = useState<string | null>(null);

  const assessments = teacherAssessments.filter(
    (item) => item.subjectId === subject.id,
  );

  const createAndGrade = () => {
    if (!name.trim()) {
      setNotice("Enter an assessment name to continue.");
      return;
    }
    setNotice(null);
    router.push(
      `/teacher/grade-entry/${subject.id}/custom?name=${encodeURIComponent(name.trim())}&max=${encodeURIComponent(maxPoints || "100")}`,
    );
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
        <Button label="Create & Grade" size="lg" onPress={createAndGrade} />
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

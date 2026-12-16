import Ionicons from "@expo/vector-icons/Ionicons";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import {
  getAssignmentDetail,
  getRosterStudent,
  getSubmissions,
} from "@tuition/shared";
import {
  Button,
  Card,
  DetailHeader,
  EmptyState,
  Notice,
  Screen,
  SectionHeading,
} from "../../../../../../components/ui";
import { useGoBack } from "../../../../../../lib/navigation";
import {
  colors,
  radius,
  spacing,
  subjectTones,
  typography,
} from "../../../../../../theme";

const algebraPreview = [
  {
    prompt: "1. Solve for x: 3x + 7 = 22",
    answer: "3x = 22 - 7 = 15 → x = 5",
  },
  {
    prompt: "2. Factor completely: x² - 9",
    answer: "x² - 3² = (x - 3)(x + 3)",
  },
  {
    prompt: "3. Find the vertex of y = (x - 2)² + 4",
    answer: "Vertex = (2, 4), opens upward",
  },
];

const calculusPreview = [
  {
    prompt: "1. Evaluate ∫ x·cos(x) dx",
    answer: "x·sin(x) + cos(x) + C",
  },
  {
    prompt: "2. Evaluate ∫ x²·e^x dx",
    answer: "e^x(x² - 2x + 2) + C",
  },
  {
    prompt: "3. Evaluate ∫ sin³(x) dx",
    answer: "-cos(x) + cos³(x)/3 + C",
  },
];

export default function TeacherSubmissionDetailScreen() {
  const params = useLocalSearchParams<{
    subjectId: string;
    assignmentId: string;
    studentId: string;
  }>();
  const assignmentId = String(params.assignmentId);
  const studentId = String(params.studentId);
  const detail = getAssignmentDetail(assignmentId);
  const student = getRosterStudent(studentId);
  const entry = getSubmissions(assignmentId).find(
    (item) => item.studentId === studentId,
  );
  const goBack = useGoBack(
    `/teacher/submissions/${String(params.subjectId)}/${assignmentId}`,
  );
  const [notice, setNotice] = useState<string | null>(null);

  const hasSubmission = Boolean(entry?.submitted && entry.fileName);
  const preview = assignmentId === "worksheet-4" ? calculusPreview : algebraPreview;
  const submittedMeta = entry?.submittedLabel
    .replace(/^Submitted\s*/, "")
    .replace(" • ", ", ");

  return (
    <Screen>
      <DetailHeader
        title={student.name}
        subtitle={`${detail.title}${submittedMeta ? ` • ${submittedMeta}` : ""}`}
        onBack={goBack}
      />

      {hasSubmission && entry ? (
        <>
          <Card style={styles.fileCard}>
            <View style={[styles.fileIcon, { backgroundColor: subjectTones.orange.bg }]}>
              <Ionicons
                name="document-text-outline"
                size={24}
                color={subjectTones.orange.fg}
              />
            </View>
            <View style={styles.fileCopy}>
              <Text style={styles.fileName}>{entry.fileName}</Text>
              <Text style={styles.fileMeta}>
                {entry.fileSize} • {entry.filePages} pages
              </Text>
            </View>
            <Button
              label="Download File"
              icon="download-outline"
              variant="secondary"
              size="sm"
              onPress={() =>
                setNotice(`Downloading ${entry.fileName}...`)
              }
              style={styles.downloadButton}
            />
          </Card>

          <SectionHeading
            title="Submission Preview"
            meta={`Page 1 of ${entry.filePages ?? 1}`}
          />
          <Card style={styles.previewCard}>
            <Text style={styles.previewTitle}>
              {detail.title} — Linear & Quadratic Equations
            </Text>
            <Text style={styles.previewStudent}>
              Student: {student.name} (#{student.directoryId})
            </Text>
            <View style={styles.previewBody}>
              {preview.map((item) => (
                <View key={item.prompt} style={styles.previewItem}>
                  <Text style={styles.previewPrompt}>{item.prompt}</Text>
                  <Text style={styles.previewAnswer}>{item.answer}</Text>
                </View>
              ))}
            </View>
          </Card>
        </>
      ) : (
        <EmptyState
          icon="document-outline"
          title="No submission yet"
          message={`${student.name} has not uploaded a file for ${detail.title}.`}
        />
      )}

      {notice ? <Notice text={notice} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  fileCard: {
    alignItems: "center",
    gap: spacing.sm,
  },
  fileIcon: {
    width: 54,
    height: 54,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  fileCopy: {
    alignItems: "center",
    gap: 4,
  },
  fileName: {
    fontSize: 15,
    fontWeight: "800",
    color: colors.text,
    textAlign: "center",
  },
  fileMeta: {
    ...typography.muted,
    fontSize: 12.5,
  },
  downloadButton: {
    marginTop: 2,
  },
  previewCard: {
    gap: spacing.xs,
    borderRadius: radius.lg,
  },
  previewTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: colors.text,
    lineHeight: 21,
  },
  previewStudent: {
    ...typography.muted,
    fontSize: 12.5,
  },
  previewBody: {
    marginTop: spacing.sm,
    gap: spacing.md,
  },
  previewItem: {
    gap: 5,
  },
  previewPrompt: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.text,
    lineHeight: 20,
  },
  previewAnswer: {
    fontSize: 13.5,
    color: colors.muted,
    lineHeight: 20,
  },
});

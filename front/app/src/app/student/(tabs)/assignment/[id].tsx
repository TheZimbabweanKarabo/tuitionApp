import Ionicons from "@expo/vector-icons/Ionicons";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { getAssignment, getAssignmentDetail } from "@tuition/shared";
import {
  Badge,
  Button,
  Card,
  DetailHeader,
  Notice,
  Screen,
  SectionHeading,
} from "../../../../components/ui";
import { useGoBack } from "../../../../lib/navigation";
import {
  colors,
  radius,
  spacing,
  subjectTones,
  typography,
} from "../../../../theme";

export default function StudentAssignmentScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const assignmentId = String(params.id);
  const detail = getAssignmentDetail(assignmentId);
  const assignment = getAssignment(assignmentId);
  const goBack = useGoBack("/student/agenda");

  const [selectedFile, setSelectedFile] = useState<string | null>(
    assignment?.status === "submitted" ? detail.attachmentName : null,
  );
  const [submitted, setSubmitted] = useState(assignment?.status === "submitted");
  const [notice, setNotice] = useState<string | null>(null);

  const statusTone =
    assignment?.status === "submitted"
      ? "success"
      : assignment?.status === "past-due"
        ? "danger"
        : "warning";

  const submit = () => {
    if (!selectedFile) {
      setNotice("Browse for a PDF solution before submitting.");
      return;
    }
    setSubmitted(true);
    setNotice("Assignment submitted successfully.");
  };

  return (
    <Screen>
      <DetailHeader
        title={detail.title}
        subtitle={`${detail.subjectLine} • ${detail.dueLine}`}
        onBack={goBack}
        right={<Badge label={submitted ? "Submitted" : detail.statusLabel} tone={statusTone} />}
      />

      <Card style={styles.instructionsCard}>
        <Text style={styles.cardHeading}>Instructions</Text>
        <Text style={styles.instructionsText}>{detail.instructions}</Text>
        <Card tone="paper" style={styles.attachmentCard}>
          <View style={[styles.attachmentIcon, { backgroundColor: subjectTones.indigo.bg }]}>
            <Ionicons
              name="document-text-outline"
              size={20}
              color={subjectTones.indigo.fg}
            />
          </View>
          <View style={styles.attachmentCopy}>
            <Text style={styles.attachmentName} numberOfLines={2}>
              {detail.attachmentName}
            </Text>
            <Text style={styles.attachmentMeta}>
              {detail.attachmentMeta} • {detail.attachmentOwner}
            </Text>
          </View>
          <Button
            label="Download"
            size="sm"
            variant="secondary"
            icon="download-outline"
            onPress={() => setNotice("Attachment download started.")}
          />
        </Card>
      </Card>

      <Card style={styles.submissionCard}>
        <Text style={styles.cardHeading}>Your Submission</Text>
        <Pressable
          onPress={() =>
            setSelectedFile(`${detail.title.replace(/\s+/g, "_")}_solution.pdf`)
          }
          style={({ pressed }) => [styles.dropzone, pressed && styles.pressed]}
        >
          <View style={styles.uploadCircle}>
            <Ionicons
              name="cloud-upload-outline"
              size={22}
              color={colors.text}
            />
          </View>
          {selectedFile ? (
            <>
              <Text style={styles.selectedTitle}>{selectedFile}</Text>
              <Text style={styles.dropHint}>Ready to submit • tap to replace</Text>
            </>
          ) : (
            <>
              <Text style={styles.dropTitle}>Drop your PDF solution here</Text>
              <Text style={styles.dropHint}>
                PDF or scanned images up to 25 MB
              </Text>
            </>
          )}
          <Button
            label={selectedFile ? "Replace File" : "Browse File"}
            size="sm"
            variant="ghost"
            onPress={() =>
              setSelectedFile(
                `${detail.title.replace(/\s+/g, "_")}_solution.pdf`,
              )
            }
          />
        </Pressable>
        <Button
          label={submitted ? "Submitted" : "Submit Assignment"}
          size="lg"
          disabled={submitted}
          onPress={submit}
          style={styles.submitButton}
        />
      </Card>

      {notice ? <Notice text={notice} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  instructionsCard: {
    gap: spacing.sm,
  },
  cardHeading: {
    ...typography.section,
    fontSize: 19,
  },
  instructionsText: {
    fontSize: 14.5,
    lineHeight: 22,
    fontWeight: "500",
    color: colors.muted,
  },
  attachmentCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    borderRadius: radius.md,
  },
  attachmentIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  attachmentCopy: {
    flex: 1,
    gap: 2,
  },
  attachmentName: {
    fontSize: 14,
    lineHeight: 19,
    fontWeight: "700",
    color: colors.text,
  },
  attachmentMeta: {
    ...typography.muted,
    fontSize: 12,
  },
  submissionCard: {
    gap: spacing.md,
  },
  dropzone: {
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: colors.borderStrong,
    backgroundColor: colors.paper,
    borderRadius: radius.md,
    alignItems: "center",
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.md,
    gap: spacing.xs,
  },
  pressed: {
    opacity: 0.78,
  },
  uploadCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  dropTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.text,
    textAlign: "center",
  },
  selectedTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.text,
    textAlign: "center",
  },
  dropHint: {
    ...typography.muted,
    fontSize: 12.5,
    textAlign: "center",
    marginBottom: 4,
  },
  submitButton: {
    width: "100%",
  },
});

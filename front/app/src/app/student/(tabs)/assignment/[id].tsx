import Ionicons from "@expo/vector-icons/Ionicons";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Linking, Pressable, StyleSheet, Text, View } from "react-native";
import {
  Badge,
  Button,
  Card,
  DetailHeader,
  EmptyState,
  Notice,
  Screen,
} from "../../../../components/ui";
import { DueCountdown } from "../../../../components/DueCountdown";
import { useAuth } from "../../../../context/AuthContext";
import {
  useWorkspace,
  useWorkspaceSnapshot,
} from "../../../../context/WorkspaceContext";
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
  const snapshot = useWorkspaceSnapshot();
  const { activeAccount, request } = useAuth();
  const { reload } = useWorkspace();
  const assignmentId = String(params.id);
  const detail = snapshot.assignmentDetails[assignmentId];
  const assignment = snapshot.allAssignments.find(
    (item) => item.id === assignmentId,
  );
  const subject = detail
    ? snapshot.subjects.find((item) => item.id === detail.subjectId)
    : undefined;
  const existingSubmission = (
    snapshot.submissionRoster[assignmentId] ?? []
  ).find((entry) => entry.studentId === snapshot.account.id);
  const initiallySubmitted = assignment?.status === "submitted";
  const goBack = useGoBack("/student/agenda");

  const [selectedFile, setSelectedFile] = useState<string | null>(
    initiallySubmitted ? (existingSubmission?.fileName ?? null) : null,
  );
  const [submitted, setSubmitted] = useState(initiallySubmitted);
  const [notice, setNotice] = useState<{
    text: string;
    tone: "success" | "neutral";
  } | null>(null);
  const [saving, setSaving] = useState(false);

  if (!detail || !subject || !activeAccount) {
    return (
      <Screen>
        <DetailHeader
          title="Assignment unavailable"
          subtitle="This assignment could not be found for your account."
          onBack={goBack}
        />
        <EmptyState
          icon="document-text-outline"
          title="Assignment not found"
          message="It may have been removed or is not available for your account."
        />
      </Screen>
    );
  }

  const locked = subject.status === "locked";
  const defaultFileName = `${detail.title.replace(/\s+/g, "_")}_${snapshot.account.fullName.replace(/\s+/g, "_")}.pdf`;
  const statusLabel = submitted ? "Submitted" : detail.statusLabel || "Pending";
  const statusTone = submitted
    ? "success"
    : assignment?.status === "past-due"
      ? "danger"
      : "warning";

  const browseFile = () => {
    if (locked) {
      setNotice({
        text: "This subject is locked. File uploads are disabled.",
        tone: "neutral",
      });
      return;
    }
    setSelectedFile(selectedFile ?? defaultFileName);
    setNotice(null);
  };

  const submit = async () => {
    if (locked) {
      setNotice({
        text: "This subject is locked. Submissions are disabled.",
        tone: "neutral",
      });
      return;
    }
    if (!selectedFile) {
      setNotice({
        text: "Browse a PDF solution before submitting.",
        tone: "neutral",
      });
      return;
    }
    if (saving) return;
    setSaving(true);
    setNotice(null);
    try {
      const registered = await request<{ file: { id: string } }>(
        activeAccount.user.id,
        "/files",
        {
          method: "POST",
          body: {
            objectPath: `submissions/${activeAccount.user.id}/${Date.now()}-${selectedFile.replace(/[^a-zA-Z0-9._-]/g, "_")}`,
            originalName: selectedFile,
            mimeType: selectedFile.toLowerCase().endsWith(".pdf")
              ? "application/pdf"
              : "application/octet-stream",
            sizeBytes: 1024 * 1024,
            purpose: "submission",
          },
        },
      );
      await request(activeAccount.user.id, `/assignments/${assignmentId}/submit`, {
        method: "POST",
        body: { fileId: registered.file.id },
      });
      setSubmitted(true);
      setNotice({
        text: submitted
          ? `Submission updated for "${detail.title}".`
          : `"${detail.title}" submitted successfully.`,
        tone: "success",
      });
      await reload();
    } catch (error) {
      setNotice({
        text:
          error instanceof Error
            ? error.message
            : "Could not submit the assignment.",
        tone: "neutral",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen>
      <DetailHeader
        title={detail.title}
        subtitle={`${detail.subjectLine} • ${detail.dueLine}`}
        onBack={goBack}
        right={<Badge label={statusLabel} tone={statusTone} />}
      />

      <DueCountdown dueAt={detail.dueAt} />

      {locked ? (
        <Notice
          text="Student access is paused while your teacher updates this subject. Downloads and submissions are disabled."
          tone="neutral"
        />
      ) : null}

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
              {detail.attachmentFileId ? detail.attachmentName : "No attachment uploaded"}
            </Text>
            <Text style={styles.attachmentMeta}>
              {detail.attachmentFileId
                ? `${detail.attachmentMeta} • ${detail.attachmentOwner}`
                : "Your teacher did not attach a file to this assignment."}
            </Text>
          </View>
          {detail.attachmentFileId ? (
            <Button
              label="Download"
              size="sm"
              variant="secondary"
              icon="download-outline"
              disabled={locked}
              onPress={async () => {
                if (!detail.attachmentFileId) return;
                try {
                  const data = await request<{ url: string }>(activeAccount.user.id, `/files/${detail.attachmentFileId}/download`);
                  await Linking.openURL(data.url);
                } catch (error) {
                  setNotice({ text: error instanceof Error ? error.message : "Could not download attachment.", tone: "neutral" });
                }
              }}
            />
          ) : null}
        </Card>
      </Card>

      <Card style={styles.submissionCard}>
        <Text style={styles.cardHeading}>Your Submission</Text>
        <Pressable
          onPress={browseFile}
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
            onPress={browseFile}
          />
        </Pressable>
        <Button
          label={
            saving
              ? "Submitting…"
              : submitted
                ? "Update Submission"
                : "Submit Assignment"
          }
          size="lg"
          disabled={locked || saving}
          onPress={() => void submit()}
          style={styles.submitButton}
        />
      </Card>

      {notice ? <Notice text={notice.text} tone={notice.tone} /> : null}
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

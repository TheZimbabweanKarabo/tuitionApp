import Ionicons from "@expo/vector-icons/Ionicons";
import * as DocumentPicker from "expo-document-picker";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Linking, Pressable, StyleSheet, Text, View } from "react-native";

type PickedFile = { name: string; uri: string; mimeType: string; size: number };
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

  const [selectedFile, setSelectedFile] = useState<PickedFile | null>(null);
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
  const displayedFileName = selectedFile?.name ?? (initiallySubmitted ? (existingSubmission?.fileName ?? null) : null);
  const statusLabel = submitted ? "Submitted" : detail.statusLabel || "Pending";
  const statusTone = submitted
    ? "success"
    : assignment?.status === "past-due"
      ? "danger"
      : "warning";

  const browseFile = async () => {
    if (locked) {
      setNotice({
        text: "This subject is locked. File uploads are disabled.",
        tone: "neutral",
      });
      return;
    }
    const result = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true, multiple: false });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    const next: PickedFile = {
      name: asset.name,
      uri: asset.uri,
      mimeType: asset.mimeType ?? "application/octet-stream",
      size: asset.size ?? 0,
    };
    if (next.size > 25 * 1024 * 1024) {
      setNotice({ text: "File must be 25 MB or smaller.", tone: "neutral" });
      return;
    }
    setSelectedFile(next);
    setNotice(null);
  };

  const uploadSubmissionFile = async (file: PickedFile) => {
    const signed = await request<{ bucket: string; objectPath: string; token: string; signedUrl: string }>(
      activeAccount.user.id,
      "/files/upload-url",
      {
        method: "POST",
        body: {
          fileName: file.name,
          mimeType: file.mimeType || "application/octet-stream",
          sizeBytes: file.size || 1,
          purpose: "submission",
        },
      },
    );
    const fileBody = await (await fetch(file.uri)).blob();
    const uploadResponse = await fetch(signed.signedUrl, {
      method: "PUT",
      headers: { "content-type": file.mimeType || "application/octet-stream" },
      body: fileBody,
    });
    if (!uploadResponse.ok) {
      throw new Error("Could not upload the file to storage.");
    }
    const data = await request<{ file: { id: string } }>(
      activeAccount.user.id,
      "/files",
      {
        method: "POST",
        body: {
          bucket: signed.bucket,
          objectPath: signed.objectPath,
          originalName: file.name,
          mimeType: file.mimeType || "application/octet-stream",
          sizeBytes: file.size || 1,
          purpose: "submission",
        },
      },
    );
    return data.file.id;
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
        text: "Choose a file before submitting.",
        tone: "neutral",
      });
      return;
    }
    if (saving) return;
    setSaving(true);
    setNotice(null);
    try {
      const fileId = await uploadSubmissionFile(selectedFile);
      await request(activeAccount.user.id, `/assignments/${assignmentId}/submit`, {
        method: "POST",
        body: { fileId },
      });
      const wasSubmitted = submitted;
      setSubmitted(true);
      setSelectedFile(null);
      setNotice({
        text: wasSubmitted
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
          onPress={() => void browseFile()}
          style={({ pressed }) => [styles.dropzone, pressed && styles.pressed]}
        >
          <View style={styles.uploadCircle}>
            <Ionicons
              name="cloud-upload-outline"
              size={22}
              color={colors.text}
            />
          </View>
          {displayedFileName ? (
            <>
              <Text style={styles.selectedTitle}>{displayedFileName}</Text>
              <Text style={styles.dropHint}>{selectedFile ? "Ready to submit • tap to replace" : "Submitted file • pick a new file to replace it"}</Text>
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
            label={displayedFileName ? "Replace File" : "Browse File"}
            size="sm"
            variant="ghost"
            onPress={() => void browseFile()}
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

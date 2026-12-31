import Ionicons from "@expo/vector-icons/Ionicons";
import * as DocumentPicker from "expo-document-picker";
import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

type PickedFile = { name: string; uri: string; mimeType: string; size: number };
import {
  Button,
  Card,
  DetailHeader,
  EmptyState,
  Field,
  Notice,
  Screen,
  SubjectSelector,
  Toggle,
} from "../../../../../components/ui";
import { useAuth } from "../../../../../context/AuthContext";
import {
  useWorkspace,
  useWorkspaceSnapshot,
} from "../../../../../context/WorkspaceContext";
import { useGoBack } from "../../../../../lib/navigation";
import {
  colors,
  radius,
  spacing,
  typography,
} from "../../../../../theme";

type UploadMode = "notes" | "assignment" | "announcement";

const modes: Array<{
  key: UploadMode;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}> = [
  { key: "notes", label: "Notes", icon: "document-text-outline" },
  { key: "assignment", label: "Assignment", icon: "clipboard-outline" },
  { key: "announcement", label: "Announcement", icon: "megaphone-outline" },
];

function parseMode(value?: string): UploadMode {
  if (value === "assignment" || value === "announcement") return value;
  return "notes";
}

function defaultDueDate() {
  const date = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  return `${String(date.getMonth() + 1).padStart(2, "0")}/${String(
    date.getDate(),
  ).padStart(2, "0")}/${date.getFullYear()}`;
}

function toIsoDate(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const us = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (us) {
    const date = new Date(
      Date.UTC(Number(us[3]), Number(us[1]) - 1, Number(us[2]), 23, 59),
    );
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
  }
  const date = new Date(trimmed);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export default function TeacherUploadScreen() {
  const params = useLocalSearchParams<{ subjectId: string; mode?: string }>();
  const snapshot = useWorkspaceSnapshot();
  const { activeAccount, request } = useAuth();
  const { reload } = useWorkspace();
  const [selectedSubjectId, setSelectedSubjectId] = useState(
    String(params.subjectId),
  );
  const subject =
    snapshot.subjects.find((item) => item.id === selectedSubjectId) ??
    snapshot.subjects.find((item) => item.id === String(params.subjectId));
  const goBack = useGoBack(
    subject ? `/teacher/subject/${subject.id}?tab=content` : "/teacher/subjects",
  );
  const subjectOptions = snapshot.subjects.map((option) => ({
    id: option.id,
    label: option.displayName,
    icon: option.icon,
    color: option.color,
  }));
  const [mode, setMode] = useState<UploadMode>(parseMode(params.mode));

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState(defaultDueDate);
  const [points, setPoints] = useState("100");
  const [headline, setHeadline] = useState("");
  const [message, setMessage] = useState("");
  const [notify, setNotify] = useState(true);
  const [attachment, setAttachment] = useState<PickedFile | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{
    text: string;
    tone: "success" | "neutral";
  } | null>(null);

  useEffect(() => {
    setMode(parseMode(params.mode));
    setSelectedSubjectId(String(params.subjectId));
    setNotice(null);
  }, [params.mode, params.subjectId]);

  if (!subject) {
    return (
      <Screen>
        <DetailHeader
          title="Subject unavailable"
          subtitle="This subject instance was not found for your account."
          onBack={goBack}
        />
        <EmptyState
          icon="document-text-outline"
          title="Subject not found"
          message="Choose a subject from your assigned subjects."
        />
      </Screen>
    );
  }

  const changeSubject = (subjectId: string) => {
    setSelectedSubjectId(subjectId);
    setTitle("");
    setDescription("");
    setHeadline("");
    setMessage("");
    setAttachment(null);
    setNotice(null);
  };

  const heading =
    mode === "notes"
      ? "Upload Content"
      : mode === "assignment"
        ? "Upload Assignment"
        : "Post Announcement";

  const submitLabel =
    mode === "notes"
      ? "Publish Notes"
      : mode === "assignment"
        ? "Post Assignment"
        : "Post Announcement";

  const pickAttachment = async () => {
    const result = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true, multiple: false });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    setAttachment({
      name: asset.name,
      uri: asset.uri,
      mimeType: asset.mimeType ?? "application/octet-stream",
      size: asset.size ?? 0,
    });
  };

  const registerFile = async (
    file: PickedFile,
    purpose: "material" | "assignment_attachment",
  ) => {
    if (!activeAccount) throw new Error("Please sign in again.");
    const signed = await request<{ bucket: string; objectPath: string; token: string; signedUrl: string }>(
      activeAccount.user.id,
      "/files/upload-url",
      {
        method: "POST",
        body: {
          fileName: file.name,
          mimeType: file.mimeType || "application/octet-stream",
          sizeBytes: file.size || 1,
          purpose,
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
          purpose,
        },
      },
    );
    return data.file.id;
  };

  const submit = async () => {
    if (!activeAccount || saving || !subject) return;
    const userId = activeAccount.user.id;

    if (mode === "notes") {
      if (!title.trim()) {
        setNotice({
          text: "Add a title before publishing notes.",
          tone: "neutral",
        });
        return;
      }
      setSaving(true);
      setNotice(null);
      try {
        const fileId = attachment
          ? await registerFile(attachment, "material")
          : null;
        await request(userId, `/instances/${subject.id}/materials`, {
          method: "POST",
          body: {
            type: "note",
            title: title.trim(),
            body: description.trim() || null,
            fileId,
          },
        });
        await reload();
        setTitle("");
        setDescription("");
        setAttachment(null);
        setNotice({
          text: `Notes published to ${subject.displayName}.`,
          tone: "success",
        });
      } catch (error) {
        setNotice({
          text:
            error instanceof Error
              ? error.message
              : "Could not publish notes.",
          tone: "neutral",
        });
      } finally {
        setSaving(false);
      }
      return;
    }

    if (mode === "assignment") {
      if (!title.trim()) {
        setNotice({
          text: "Add an assignment title first.",
          tone: "neutral",
        });
        return;
      }
      const maxScore = Number(points);
      if (!Number.isInteger(maxScore) || maxScore <= 0) {
        setNotice({
          text: "Total points must be a positive whole number.",
          tone: "neutral",
        });
        return;
      }
      const dueAt = toIsoDate(dueDate);
      if (!dueAt) {
        setNotice({
          text: "Enter a valid due date (MM/DD/YYYY).",
          tone: "neutral",
        });
        return;
      }
      setSaving(true);
      setNotice(null);
      try {
        const attachmentFileId = attachment
          ? await registerFile(attachment, "assignment_attachment")
          : null;
        await request(userId, `/instances/${subject.id}/assessments`, {
          method: "POST",
          body: {
            type: "assignment",
            title: title.trim(),
            maxScore,
            instructions: description.trim() || null,
            dueAt,
            attachmentFileId,
          },
        });
        await reload();
        setTitle("");
        setDescription("");
        setPoints("100");
        setAttachment(null);
        setNotice({
          text: `"${title.trim()}" posted for ${new Date(dueAt).toLocaleDateString(
            "en-US",
            { month: "short", day: "numeric" },
          )}.`,
          tone: "success",
        });
      } catch (error) {
        setNotice({
          text:
            error instanceof Error
              ? error.message
              : "Could not post assignment.",
          tone: "neutral",
        });
      } finally {
        setSaving(false);
      }
      return;
    }

    if (!headline.trim() || !message.trim()) {
      setNotice({
        text: "Add a headline and message to post.",
        tone: "neutral",
      });
      return;
    }
    setSaving(true);
    setNotice(null);
    try {
      await request(userId, `/instances/${subject.id}/announcements`, {
        method: "POST",
        body: {
          title: headline.trim(),
          body: message.trim(),
          audience: "all",
        },
      });
      await reload();
      setHeadline("");
      setMessage("");
      setNotice({
        text: notify
          ? `Announcement posted. All ${subject.studentsCount} students notified.`
          : "Announcement posted to the subject stream.",
        tone: "success",
      });
    } catch (error) {
      setNotice({
        text:
          error instanceof Error
            ? error.message
            : "Could not post announcement.",
        tone: "neutral",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen>
      <DetailHeader
        title={heading}
        subtitle={`${subject.displayName} • ${subject.term}`}
        onBack={goBack}
      />
      <SubjectSelector
        options={subjectOptions}
        value={subject.id}
        onChange={changeSubject}
      />
      <View style={styles.modeTabs}>
        {modes.map((item) => {
          const active = item.key === mode;
          return (
            <Pressable
              key={item.key}
              onPress={() => {
                setMode(item.key);
                setNotice(null);
              }}
              style={[styles.modeTab, active && styles.modeTabActive]}
            >
              <Ionicons
                name={item.icon}
                size={14}
                color={active ? colors.white : colors.muted}
              />
              <Text
                style={[
                  styles.modeTabText,
                  active && styles.modeTabTextActive,
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Card style={styles.formCard}>
        {mode === "notes" ? (
          <>
            <Field
              label="Title"
              value={title}
              onChangeText={setTitle}
              placeholder="e.g., Chapter 5: Series & Sequences Notes"
            />
            <Field
              label="Description / Instructions"
              value={description}
              onChangeText={setDescription}
              placeholder="Add study notes summary, instructions, or announcement details..."
              multiline
            />
            <Dropzone
              title="Drop PDF or document here"
              hint="PDF, DOCX, or slides up to 25 MB"
              attachment={attachment?.name ?? null}
              onBrowse={() => void pickAttachment()}
            />
          </>
        ) : null}

        {mode === "assignment" ? (
          <>
            <Field
              label="Assignment Title"
              value={title}
              onChangeText={setTitle}
              placeholder="e.g., Problem Set 6: Series & Sequences"
            />
            <Field
              label="Instructions"
              value={description}
              onChangeText={setDescription}
              placeholder="Outline submission guidelines, problem numbers, and grading criteria..."
              multiline
            />
            <Field
              label="Due Date"
              value={dueDate}
              onChangeText={setDueDate}
              placeholder="MM/DD/YYYY"
            />
            <Field
              label="Total Points"
              value={points}
              onChangeText={setPoints}
              placeholder="100"
              keyboardType="number-pad"
            />
            <Dropzone
              title="Drop worksheet or PDF here"
              hint="PDF, DOCX, or ZIP up to 25 MB"
              attachment={attachment?.name ?? null}
              onBrowse={() => void pickAttachment()}
            />
          </>
        ) : null}

        {mode === "announcement" ? (
          <>
            <Field
              label="Headline"
              value={headline}
              onChangeText={setHeadline}
              placeholder="e.g., Extra Review Session This Friday"
            />
            <Field
              label="Message"
              value={message}
              onChangeText={setMessage}
              placeholder={`Write an update for all ${subject.studentsCount} enrolled students in ${subject.displayName}...`}
              multiline
              style={styles.tallField}
            />
            <Toggle
              value={notify}
              onChange={setNotify}
              icon="notifications-outline"
              label="Notify Students Immediately"
              description={`Send push alert to all ${subject.studentsCount} students`}
            />
          </>
        ) : null}

        <View style={styles.actions}>
          <Button label="Cancel" variant="secondary" onPress={goBack} />
          <Button
            label={saving ? "Saving…" : submitLabel}
            disabled={saving}
            onPress={() => void submit()}
          />
        </View>
      </Card>

      {notice ? <Notice text={notice.text} tone={notice.tone} /> : null}
    </Screen>
  );
}

function Dropzone({
  title,
  hint,
  attachment,
  onBrowse,
}: {
  title: string;
  hint: string;
  attachment: string | null;
  onBrowse: () => void;
}) {
  return (
    <View style={styles.fieldGroup}>
      <Text style={styles.fieldLabel}>Attachment</Text>
      <Pressable onPress={onBrowse} style={styles.dropzone}>
        <View style={styles.uploadCircle}>
          <Ionicons
            name="document-attach-outline"
            size={21}
            color={colors.text}
          />
        </View>
        <Text style={styles.dropTitle}>{attachment ?? title}</Text>
        <Text style={styles.dropHint}>{hint}</Text>
        <Button
          label={attachment ? "Replace File" : "Browse File"}
          size="sm"
          variant="ghost"
          onPress={onBrowse}
        />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  modeTabs: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  modeTab: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.surface,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: radius.pill,
  },
  modeTabActive: {
    backgroundColor: colors.ink,
  },
  modeTabText: {
    fontSize: 11.5,
    fontWeight: "700",
    color: colors.muted,
  },
  modeTabTextActive: {
    color: colors.white,
  },
  formCard: {
    gap: spacing.md,
  },
  tallField: {
    minHeight: 120,
  },
  fieldGroup: {
    gap: 6,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.text,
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
  uploadCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 2,
  },
  dropTitle: {
    fontSize: 14.5,
    fontWeight: "700",
    color: colors.text,
    textAlign: "center",
  },
  dropHint: {
    ...typography.muted,
    fontSize: 12,
    textAlign: "center",
    marginBottom: 4,
  },
  actions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: spacing.xs,
  },
});

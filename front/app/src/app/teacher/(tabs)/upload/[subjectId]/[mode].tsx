import Ionicons from "@expo/vector-icons/Ionicons";
import * as DocumentPicker from "expo-document-picker";
import { useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";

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
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function formatDateLabel(value: string) {
  const m = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return "Select due date";
  const date = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}


function parseYmd(value: string) {
  const m = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  return { year: Number(m[1]), month: Number(m[2]) - 1, day: Number(m[3]) };
}

function CalendarPicker({ value, onSelect, onClose }: { value: string; onSelect: (value: string) => void; onClose: () => void }) {
  const selected = parseYmd(value);
  const initial = selected ? new Date(selected.year, selected.month, 1) : new Date();
  const [cursor, setCursor] = useState(new Date(initial.getFullYear(), initial.getMonth(), 1));
  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = useMemo(() => {
    const out: Array<number | null> = [];
    for (let i = 0; i < firstDay; i += 1) out.push(null);
    for (let d = 1; d <= daysInMonth; d += 1) out.push(d);
    while (out.length % 7 !== 0) out.push(null);
    return out;
  }, [firstDay, daysInMonth]);
  const monthLabel = cursor.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const pad = (n: number) => String(n).padStart(2, "0");
  const isSelected = (day: number) => selected && selected.year === year && selected.month === month && selected.day === day;
  return (
    <View>
      <View style={styles.calendarHeader}>
        <Pressable style={styles.calendarNav} onPress={() => setCursor(new Date(year, month - 1, 1))}>
          <Ionicons name="chevron-back" size={18} color={colors.text} />
        </Pressable>
        <Text style={styles.calendarTitle}>{monthLabel}</Text>
        <Pressable style={styles.calendarNav} onPress={() => setCursor(new Date(year, month + 1, 1))}>
          <Ionicons name="chevron-forward" size={18} color={colors.text} />
        </Pressable>
      </View>
      <View style={styles.weekRow}>
        {["Su","Mo","Tu","We","Th","Fr","Sa"].map((d) => <Text key={d} style={styles.weekDay}>{d}</Text>)}
      </View>
      <View style={styles.daysGrid}>
        {cells.map((day, idx) => {
          if (!day) return <View key={`e-${idx}`} style={styles.dayCell} />;
          const selectedDay = isSelected(day);
          return (
            <Pressable
              key={`${year}-${month}-${day}`}
              style={[styles.dayCell, selectedDay && styles.dayCellSelected]}
              onPress={() => onSelect(`${year}-${pad(month + 1)}-${pad(day)}`)}
            >
              <Text style={[styles.dayText, selectedDay && styles.dayTextSelected]}>{day}</Text>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.calendarActions}>
        <Button label="Cancel" variant="ghost" size="sm" onPress={onClose} />
      </View>
    </View>
  );
}
function toIsoDate(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const ymd = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (ymd) {
    const date = new Date(Number(ymd[1]), Number(ymd[2]) - 1, Number(ymd[3]), 23, 59, 0, 0);
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
  }
  const us = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (us) {
    const date = new Date(Number(us[3]), Number(us[1]) - 1, Number(us[2]), 23, 59, 0, 0);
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
  const [duePickerOpen, setDuePickerOpen] = useState(false);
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
          text: "Select a valid due date.",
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
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Due Date</Text>
              <Pressable style={styles.datePickerButton} onPress={() => setDuePickerOpen(true)}>
                <Ionicons name="calendar-outline" size={18} color={colors.muted} />
                <Text style={styles.datePickerValue}>{formatDateLabel(dueDate)}</Text>
                <Text style={styles.datePickerHint}>23:59</Text>
              </Pressable>
              <Text style={styles.helperText}>Select the due date from the calendar.</Text>
            </View>
            <Modal visible={duePickerOpen} transparent animationType="fade" onRequestClose={() => setDuePickerOpen(false)}>
              <View style={styles.modalBackdrop}>
                <View style={styles.calendarCard}>
                  <CalendarPicker
                    value={dueDate}
                    onSelect={(value) => { setDueDate(value); setDuePickerOpen(false); }}
                    onClose={() => setDuePickerOpen(false)}
                  />
                </View>
              </View>
            </Modal>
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
  field: { gap: spacing.sm },
  datePickerButton: {
    minHeight: 48,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: "rgba(255,255,255,0.92)",
    paddingHorizontal: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  datePickerValue: { ...typography.body, color: colors.text, flex: 1 },
  datePickerHint: { ...typography.small, color: colors.muted },
  helperText: { ...typography.small, color: colors.muted },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(15,23,42,0.35)",
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.xl,
  },
  calendarCard: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  calendarHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: spacing.md },
  calendarNav: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: colors.surfaceMuted },
  calendarTitle: { ...typography.cardTitle, color: colors.text },
  weekRow: { flexDirection: "row", marginBottom: spacing.xs },
  weekDay: { width: "14.28%", textAlign: "center", ...typography.small, color: colors.muted, fontWeight: "700" },
  daysGrid: { flexDirection: "row", flexWrap: "wrap" },
  dayCell: { width: "14.28%", aspectRatio: 1, alignItems: "center", justifyContent: "center", borderRadius: radius.md },
  dayCellSelected: { backgroundColor: colors.indigo },
  dayText: { ...typography.body, color: colors.text },
  dayTextSelected: { color: colors.white, fontWeight: "700" },
  calendarActions: { marginTop: spacing.md, alignItems: "flex-end" },
});

import Ionicons from "@expo/vector-icons/Ionicons";
import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import {
  getSubject,
  teacherAssignedSubjectIds,
} from "@tuition/shared";
import {
  Button,
  Card,
  DetailHeader,
  Field,
  Notice,
  Screen,
  SubjectSelector,
  Toggle,
} from "../../../../../components/ui";
import { useGoBack } from "../../../../../lib/navigation";
import {
  colors,
  radius,
  spacing,
  typography,
} from "../../../../../theme";

type UploadMode = "notes" | "assignment" | "announcement";

const modes: Array<{ key: UploadMode; label: string; icon: keyof typeof Ionicons.glyphMap }> = [
  { key: "notes", label: "Notes", icon: "document-text-outline" },
  { key: "assignment", label: "Assignment", icon: "clipboard-outline" },
  { key: "announcement", label: "Announcement", icon: "megaphone-outline" },
];

function parseMode(value?: string): UploadMode {
  if (value === "assignment" || value === "announcement") return value;
  return "notes";
}

const subjectOptions = teacherAssignedSubjectIds.map((subjectId) => {
  const subject = getSubject(subjectId);
  return {
    id: subject.id,
    label: subject.displayName,
    icon: subject.icon,
    color: subject.color,
  };
});

export default function TeacherUploadScreen() {
  const params = useLocalSearchParams<{ subjectId: string; mode?: string }>();
  const [selectedSubjectId, setSelectedSubjectId] = useState(
    String(params.subjectId),
  );
  const subject = getSubject(selectedSubjectId);
  const goBack = useGoBack(`/teacher/subject/${subject.id}`);
  const [mode, setMode] = useState<UploadMode>(parseMode(params.mode));

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("12/22/2026");
  const [points, setPoints] = useState("100");
  const [headline, setHeadline] = useState("");
  const [message, setMessage] = useState("");
  const [notify, setNotify] = useState(true);
  const [attachment, setAttachment] = useState<string | null>(null);
  const [notice, setNotice] = useState<{
    text: string;
    tone: "success" | "neutral";
  } | null>(null);

  useEffect(() => {
    setMode(parseMode(params.mode));
    setSelectedSubjectId(String(params.subjectId));
    setNotice(null);
  }, [params.mode, params.subjectId]);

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

  const defaultAttachment =
    mode === "notes"
      ? "Chapter_5_Series_Notes.pdf"
      : "Problem_Set_6_Series.pdf";

  const submit = () => {
    if (mode === "notes") {
      if (!title.trim()) {
        setNotice({ text: "Add a title before publishing notes.", tone: "neutral" });
        return;
      }
      setNotice({ text: "Notes published to the subject stream.", tone: "success" });
    } else if (mode === "assignment") {
      if (!title.trim()) {
        setNotice({ text: "Add an assignment title first.", tone: "neutral" });
        return;
      }
      setNotice({
        text: `"${title.trim()}" posted with a due date of ${dueDate || "Dec 22"}.`,
        tone: "success",
      });
    } else if (!headline.trim() || !message.trim()) {
      setNotice({ text: "Add a headline and message to post.", tone: "neutral" });
    } else {
      setNotice({
        text: notify
          ? "Announcement posted and students notified immediately."
          : "Announcement posted to the subject stream.",
        tone: "success",
      });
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
              attachment={attachment}
              onBrowse={() => setAttachment(defaultAttachment)}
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
              attachment={attachment}
              onBrowse={() => setAttachment(defaultAttachment)}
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
          <Button label={submitLabel} onPress={submit} />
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

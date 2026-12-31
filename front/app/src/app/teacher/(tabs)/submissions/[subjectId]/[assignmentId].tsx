import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Alert, Linking, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import {
  Avatar,
  Button,
  Card,
  DetailHeader,
  EmptyState,
  Notice,
  Screen,
  SearchField,
} from "../../../../../components/ui";
import { DueCountdown } from "../../../../../components/DueCountdown";
import { useAuth } from "../../../../../context/AuthContext";
import { useWorkspace, useWorkspaceSnapshot } from "../../../../../context/WorkspaceContext";
import { useGoBack } from "../../../../../lib/navigation";
import { colors, spacing, typography } from "../../../../../theme";

function localDateTimeInputValue(date = new Date()) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function TeacherSubmissionsScreen() {
  const router = useRouter();
  const snapshot = useWorkspaceSnapshot();
  const { activeAccount, request } = useAuth();
  const { reload } = useWorkspace();
  const params = useLocalSearchParams<{
    subjectId: string;
    assignmentId: string;
  }>();
  const subject = snapshot.subjects.find(
    (item) => item.id === String(params.subjectId),
  );
  const assignmentId = String(params.assignmentId);
  const detail = snapshot.assignmentDetails[assignmentId];
  const roster = subject
    ? ((snapshot.studentRosterBySubject ?? {})[subject.id] ?? [])
    : [];
  const studentById = new Map(roster.map((student) => [student.id, student]));
  const rows = snapshot.submissionRoster[assignmentId] ?? [];
  const goBack = useGoBack(
    subject ? `/teacher/subject/${subject.id}?tab=content` : "/teacher/subjects",
  );
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [extending, setExtending] = useState(false);
  const [dueAtInput, setDueAtInput] = useState(localDateTimeInputValue(new Date(Date.now() + 24 * 60 * 60 * 1000)));

  if (!subject || !detail) {
    return (
      <Screen>
        <DetailHeader
          title="Assignment unavailable"
          subtitle="This assignment could not be found for your account."
          onBack={goBack}
        />
        <EmptyState
          icon="search-outline"
          title="Assignment not found"
          message="Choose a subject and assignment from your subjects."
        />
      </Screen>
    );
  }

  const filtered = rows.filter((entry) => {
    const student = studentById.get(entry.studentId);
    return `${student?.name ?? ""} ${student?.directoryId ?? ""}`
      .toLowerCase()
      .includes(query.toLowerCase());
  });
  const submittedCount = rows.filter((entry) => entry.submitted).length;
  const isPastDue = new Date(detail.dueAt).getTime() <= Date.now();

  const extendDeadline = async () => {
    if (!activeAccount) return;
    const dueAt = new Date(dueAtInput);
    if (Number.isNaN(dueAt.getTime())) { setNotice("Enter a valid new deadline."); return; }
    setExtending(true);
    setNotice(null);
    try {
      await request(activeAccount.user.id, `/assignments/${assignmentId}/due-date`, { method: "PATCH", body: { dueAt: dueAt.toISOString() } });
      setNotice("Deadline updated.");
      await reload();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not extend the deadline.");
    } finally {
      setExtending(false);
    }
  };

  const downloadAttachment = async () => {
    if (!activeAccount || !detail.attachmentFileId) return;
    try {
      const data = await request<{ url: string; file: { originalName: string } }>(activeAccount.user.id, `/files/${detail.attachmentFileId}/download`);
      await Linking.openURL(data.url);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not download attachment.");
    }
  };

  const deleteAttachment = () => {
    if (!activeAccount || !detail.attachmentFileId) return;
    Alert.alert("Delete attachment", `Delete "${detail.attachmentName}"?`, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: async () => {
        try {
          await request(activeAccount.user.id, `/files/${detail.attachmentFileId}`, { method: "DELETE" });
          setNotice("Attachment deleted.");
          await reload();
        } catch (error) {
          setNotice(error instanceof Error ? error.message : "Could not delete attachment.");
        }
      } },
    ]);
  };

  return (
    <Screen>
      <DetailHeader
        title={detail.title}
        subtitle={`${subject.displayName} • ${submittedCount}/${rows.length} submitted`}
        onBack={goBack}
      />

      <DueCountdown dueAt={detail.dueAt} />
      {notice ? <Notice text={notice} /> : null}

      <Card style={styles.manageCard}>
        <Text style={styles.manageTitle}>Assignment attachment</Text>
        <Text style={styles.manageMeta}>{detail.attachmentFileId ? detail.attachmentName : "No document attached."}</Text>
        <View style={styles.manageActions}>
          {detail.attachmentFileId ? <Button label="Download" size="sm" variant="secondary" onPress={() => void downloadAttachment()} /> : null}
          {detail.attachmentFileId ? <Button label="Delete file" size="sm" variant="dangerSoft" onPress={() => void deleteAttachment()} /> : null}
        </View>
      </Card>

      {isPastDue ? (
        <Card style={styles.manageCard}>
          <Text style={styles.manageTitle}>Extend deadline</Text>
          <Text style={styles.manageMeta}>This assignment is past due. Enter a new deadline (YYYY-MM-DDTHH:MM).</Text>
          <TextInput style={styles.input} value={dueAtInput} onChangeText={setDueAtInput} placeholder="2026-06-10T23:59" autoCapitalize="none" />
          <View style={styles.manageActions}>
            <Button label={extending ? "Saving…" : "Extend deadline"} size="sm" disabled={extending} onPress={() => void extendDeadline()} />
          </View>
        </Card>
      ) : null}

      <SearchField
        value={query}
        onChangeText={setQuery}
        placeholder="Search students..."
      />

      <View style={styles.list}>
        {filtered.length ? (
          filtered.map((entry) => {
            const student = studentById.get(entry.studentId);
            const name = student?.name ?? "Student";
            const initials = student?.initials ?? "S";
            return (
              <Card key={entry.studentId} style={styles.card}>
                <Avatar initials={initials} />
                <View style={styles.copy}>
                  <Text style={styles.name}>{name}</Text>
                  <Text style={styles.meta}>{entry.submittedLabel}</Text>
                </View>
                {entry.submitted ? (
                  <Button
                    label="View"
                    size="sm"
                    variant="secondary"
                    onPress={() =>
                      router.push(
                        `/teacher/submission/${subject.id}/${assignmentId}/${entry.studentId}`,
                      )
                    }
                  />
                ) : (
                  <Pressable
                    onPress={() =>
                      router.push(
                        `/teacher/submission/${subject.id}/${assignmentId}/${entry.studentId}`,
                      )
                    }
                  >
                    <Text style={styles.pending}>Pending</Text>
                  </Pressable>
                )}
              </Card>
            );
          })
        ) : (
          <EmptyState
            icon="search-outline"
            title="No students found"
            message="Try a different name or directory ID."
          />
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.sm },
  card: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  copy: { flex: 1, gap: 2 },
  name: { fontSize: 15, fontWeight: "700", color: colors.text },
  meta: { ...typography.muted, fontSize: 12 },
  pending: { fontSize: 13, fontWeight: "700", color: colors.muted, paddingHorizontal: spacing.xs },
  manageCard: { gap: 8 },
  manageTitle: { fontSize: 14, fontWeight: "800", color: colors.text },
  manageMeta: { ...typography.muted, fontSize: 12 },
  manageActions: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  input: { minHeight: 44, borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 12, fontSize: 13, color: colors.text, backgroundColor: colors.surface },
});

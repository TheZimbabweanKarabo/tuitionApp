import { useLocalSearchParams, useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Alert, Linking, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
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
import { colors, radius, spacing, typography } from "../../../../../theme";

function defaultDueDate() {
  const date = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
function formatDateLabel(value: string) {
  const m = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return "Select new deadline";
  const date = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}
function parseYmd(value: string) {
  const m = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  return { year: Number(m[1]), month: Number(m[2]) - 1, day: Number(m[3]) };
}
function toIsoEndOfDay(value: string): string | null {
  const p = parseYmd(value.trim());
  if (!p) return null;
  const date = new Date(p.year, p.month, p.day, 23, 59, 0, 0);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}
function CalendarPicker({ value, onSelect, onClose }: { value: string; onSelect: (value: string) => void; onClose: () => void }) {
  const selected = parseYmd(value);
  const initial = selected ? new Date(selected.year, selected.month, 1) : new Date();
  const [cursor, setCursor] = useState(new Date(initial.getFullYear(), initial.getMonth(), 1));
  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = useMemo(() => { const out: Array<number | null> = []; for (let i=0;i<firstDay;i++) out.push(null); for (let d=1; d<=daysInMonth; d++) out.push(d); while(out.length%7!==0) out.push(null); return out; }, [firstDay, daysInMonth]);
  const monthLabel = cursor.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const pad = (n: number) => String(n).padStart(2, "0");
  const isSelected = (day: number) => selected && selected.year === year && selected.month === month && selected.day === day;
  return (
    <View>
      <View style={styles.calendarHeader}>
        <Pressable style={styles.calendarNav} onPress={() => setCursor(new Date(year, month - 1, 1))}><Ionicons name="chevron-back" size={18} color={colors.text} /></Pressable>
        <Text style={styles.calendarTitle}>{monthLabel}</Text>
        <Pressable style={styles.calendarNav} onPress={() => setCursor(new Date(year, month + 1, 1))}><Ionicons name="chevron-forward" size={18} color={colors.text} /></Pressable>
      </View>
      <View style={styles.weekRow}>{["Su","Mo","Tu","We","Th","Fr","Sa"].map((d) => <Text key={d} style={styles.weekDay}>{d}</Text>)}</View>
      <View style={styles.daysGrid}>{cells.map((day, idx) => day ? (
        <Pressable key={`${year}-${month}-${day}`} style={[styles.dayCell, isSelected(day) && styles.dayCellSelected]} onPress={() => onSelect(`${year}-${pad(month+1)}-${pad(day)}`)}>
          <Text style={[styles.dayText, isSelected(day) && styles.dayTextSelected]}>{day}</Text>
        </Pressable>
      ) : <View key={`e-${idx}`} style={styles.dayCell} />)}</View>
      <View style={styles.calendarActions}><Button label="Cancel" variant="ghost" size="sm" onPress={onClose} /></View>
    </View>
  );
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
  const [dueAtInput, setDueAtInput] = useState(defaultDueDate());
  const [duePickerOpen, setDuePickerOpen] = useState(false);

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
    const dueAtIso = toIsoEndOfDay(dueAtInput);
    if (!dueAtIso) { setNotice("Select a valid new deadline."); return; }
    setExtending(true);
    setNotice(null);
    try {
      await request(activeAccount.user.id, `/assignments/${assignmentId}/due-date`, { method: "PATCH", body: { dueAt: dueAtIso } });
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
          <Text style={styles.manageMeta}>This assignment is past due. Pick a new deadline for the class.</Text>
          <Pressable style={styles.datePickerButton} onPress={() => setDuePickerOpen(true)}>
            <Ionicons name="calendar-outline" size={18} color={colors.muted} />
            <Text style={styles.datePickerValue}>{formatDateLabel(dueAtInput)}</Text>
            <Text style={styles.datePickerHint}>23:59</Text>
          </Pressable>
          <Modal visible={duePickerOpen} transparent animationType="fade" onRequestClose={() => setDuePickerOpen(false)}>
            <View style={styles.modalBackdrop}>
              <View style={styles.calendarCard}>
                <CalendarPicker value={dueAtInput} onSelect={(value) => { setDueAtInput(value); setDuePickerOpen(false); }} onClose={() => setDuePickerOpen(false)} />
              </View>
            </View>
          </Modal>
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
  datePickerButton: { minHeight: 46, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: "rgba(255,255,255,0.92)", paddingHorizontal: spacing.lg, flexDirection: "row", alignItems: "center", gap: spacing.sm },
  datePickerValue: { ...typography.body, color: colors.text, flex: 1 },
  datePickerHint: { ...typography.small, color: colors.muted },
  modalBackdrop: { flex: 1, backgroundColor: "rgba(15,23,42,0.35)", alignItems: "center", justifyContent: "center", padding: spacing.xl },
  calendarCard: { width: "100%", maxWidth: 360, backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing.lg, borderWidth: 1, borderColor: colors.border },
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

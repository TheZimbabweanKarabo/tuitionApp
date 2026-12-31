import Ionicons from "@expo/vector-icons/Ionicons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, Linking, Modal, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { letterForScore, type SubjectInstance } from "@tuition/shared";
import {
  Avatar,
  Badge,
  Button,
  Card,
  DetailHeader,
  EmptyState,
  FilterChips,
  Notice,
  RoundIconButton,
  Screen,
  SectionHeading,
  Toggle,
  Field,
} from "../../../../components/ui";
import { UnderlineTabs } from "../../../../components/UnderlineTabs";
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

const TABS = ["Content", "Grades", "Attendance", "Announcements", "Comments"] as const;
type TeacherTab = (typeof TABS)[number];

function parseTab(value?: string): TeacherTab {
  const normalized = (value ?? "").toLowerCase();
  return TABS.find((tab) => tab.toLowerCase() === normalized) ?? "Content";
}

const attendanceStatuses = ["Present", "Late", "Absent", "Excused"] as const;
type AttendanceStatus = (typeof attendanceStatuses)[number];

export default function TeacherSubjectScreen() {
  const snapshot = useWorkspaceSnapshot();
  const params = useLocalSearchParams<{ id: string; tab?: string }>();
  const subject = snapshot.subjects.find(
    (item) => item.id === String(params.id),
  );
  const goBack = useGoBack("/teacher/subjects");
  const paramTab = Array.isArray(params.tab) ? params.tab[0] : params.tab;

  if (!subject) {
    return (
      <Screen>
        <DetailHeader
          title="Subject unavailable"
          subtitle="This subject instance was not found for your account."
          onBack={goBack}
        />
        <EmptyState
          icon="school-outline"
          title="Subject not found"
          message="Return to your subjects and choose another instance."
        />
      </Screen>
    );
  }

  return (
    <TeacherSubjectContent
      key={subject.id}
      subject={subject}
      paramTab={paramTab}
      goBack={goBack}
    />
  );
}

function TeacherSubjectContent({
  subject,
  paramTab,
  goBack,
}: {
  subject: SubjectInstance;
  paramTab?: string;
  goBack: () => void;
}) {
  const router = useRouter();
  const snapshot = useWorkspaceSnapshot();
  const { activeAccount, request } = useAuth();
  const { reload } = useWorkspace();

  const assessments = snapshot.teacherAssessments.filter(
    (item) => item.subjectId === subject.id,
  );
  const roster = (snapshot.studentRosterBySubject ?? {})[subject.id] ?? [];
  const materials = (snapshot.teacherMaterialsBySubject ?? {})[subject.id] ?? [];
  const enrollments = (snapshot.enrollmentsBySubject ?? {})[subject.id] ?? [];
  const sessions = (snapshot.attendanceSessionsBySubject ?? {})[subject.id] ?? [];
  const announcements = (snapshot.announcementsBySubject ?? {})[subject.id] ?? [];
  const comments = (snapshot.subjectCommentsBySubject ?? {})[subject.id] ?? [];
  const commentRows = comments.length ? comments : enrollments.map((enrollment) => {
    const student = roster.find((person) => person.id === enrollment.studentId);
    return { enrollmentId: enrollment.id, studentId: enrollment.studentId, studentName: student?.name ?? "Student", directoryId: student?.directoryId ?? "—", comment: null, authorName: null, updatedAt: null };
  });

  const [tab, setTab] = useState<TeacherTab>(parseTab(paramTab));
  const [accessOpen, setAccessOpen] = useState(subject.status === "open");
  const [selectedAssessmentId, setSelectedAssessmentId] = useState(
    assessments[0]?.id ?? "",
  );
  const [attendance, setAttendance] = useState<Record<string, AttendanceStatus>>({});
  const [notice, setNotice] = useState<{ text: string; tone: "success" | "neutral" } | null>(null);
  const [savingAccess, setSavingAccess] = useState(false);
  const [savingAttendance, setSavingAttendance] = useState(false);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [creatingSession, setCreatingSession] = useState(false);
  const [sessionDate, setSessionDate] = useState(() => { const n=new Date(); return `${n.getFullYear()}-${String(n.getMonth()+1).padStart(2,"0")}-${String(n.getDate()).padStart(2,"0")}`; });
  const [sessionTopic, setSessionTopic] = useState("");
  const [announcementOpen, setAnnouncementOpen] = useState<(typeof announcements)[number] | null>(null);
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [commentSavingId, setCommentSavingId] = useState<string | null>(null);

  useEffect(() => { if (paramTab) setTab(parseTab(paramTab)); }, [paramTab]);

  const selectedAssessment = assessments.find((item) => item.id === selectedAssessmentId) ?? assessments[0];
  const selectedSession = sessions.find((s) => s.id === selectedSessionId) ?? null;

  useEffect(() => {
    if (!activeAccount || !selectedSessionId) return;
    let cancelled = false;
    void request<{ items: Array<{ enrollmentId: string; status: "present" | "late" | "absent" | "excused" | null }> }>(activeAccount.user.id, `/attendance/sessions/${selectedSessionId}`)
      .then((data) => {
        if (cancelled) return;
        const map: Record<string, AttendanceStatus> = {};
        for (const item of data.items) {
          if (item.status) map[item.enrollmentId] = (item.status.charAt(0).toUpperCase() + item.status.slice(1)) as AttendanceStatus;
        }
        setAttendance(map);
      })
      .catch((error) => { if (!cancelled) setNotice({ text: error instanceof Error ? error.message : "Could not load session.", tone: "neutral" }); });
    return () => { cancelled = true; };
  }, [activeAccount, request, selectedSessionId]);

  const presentCount = enrollments.filter((e) => attendance[e.id] === "Present").length;
  const lateCount = enrollments.filter((e) => attendance[e.id] === "Late").length;
  const absentCount = enrollments.filter((e) => attendance[e.id] === "Absent").length;
  const excusedCount = enrollments.filter((e) => attendance[e.id] === "Excused").length;

  const cycleAttendance = (enrollmentId: string) => {
    const current = attendance[enrollmentId];
    if (!current) { setAttendance((prev) => ({ ...prev, [enrollmentId]: "Present" })); return; }
    const next = attendanceStatuses[(attendanceStatuses.indexOf(current) + 1) % attendanceStatuses.length];
    setAttendance((prev) => ({ ...prev, [enrollmentId]: next }));
    setNotice(null);
  };

  const updateAccess = async (value: boolean) => {
    if (!activeAccount || savingAccess) return;
    const previous = accessOpen;
    setAccessOpen(value);
    setSavingAccess(true);
    setNotice(null);
    try {
      await request(activeAccount.user.id, `/subjects/instances/${subject.id}`, {
        method: "PATCH",
        body: { status: value ? "open" : "locked" },
      });
      await reload();
      setNotice({
        text: `Student access ${value ? "opened" : "closed"} for ${subject.displayName}.`,
        tone: "success",
      });
    } catch (error) {
      setAccessOpen(previous);
      setNotice({
        text:
          error instanceof Error
            ? error.message
            : "Could not update student access.",
        tone: "neutral",
      });
    } finally {
      setSavingAccess(false);
    }
  };

  const saveAttendance = async () => {
    if (!activeAccount || savingAttendance) return;
    const records = enrollments.map((enrollment) => {
      const status = attendance[enrollment.id];
      if (!status) return null;
      return { enrollmentId: enrollment.id, status: status.toLowerCase() as "present" | "late" | "absent" | "excused" };
    });
    if (records.some((r) => r === null)) {
      setNotice({ text: "Mark every student before saving.", tone: "neutral" });
      return;
    }
    setSavingAttendance(true);
    setNotice(null);
    try {
      if (selectedSession) {
        await request(activeAccount.user.id, `/attendance/sessions/${selectedSession.id}`, { method: "PUT", body: { topic: selectedSession.topic, records } });
        setNotice({ text: `Attendance saved for Session ${selectedSession.sessionNumber}.`, tone: "success" });
      } else {
        await request(activeAccount.user.id, `/instances/${subject.id}/attendance/sessions`, { method: "POST", body: { sessionDate, topic: sessionTopic.trim() || "Class session", records } });
        setNotice({ text: "Attendance saved.", tone: "success" });
        setCreatingSession(false);
      }
      await reload();
      setSelectedSessionId(null);
    } catch (error) {
      setNotice({ text: error instanceof Error ? error.message : "Could not save attendance.", tone: "neutral" });
    } finally {
      setSavingAttendance(false);
    }
  };

  const openPlusAction = () => {
    if (tab === "Grades") { router.push(`/teacher/grade-select/${subject.id}`); return; }
    if (tab === "Content") { router.push(`/teacher/upload/${subject.id}/notes`); return; }
    if (tab === "Announcements") { router.push(`/teacher/upload/${subject.id}/announcement`); return; }
    if (tab === "Comments") { setNotice({ text: "Edit a student comment below and save it.", tone: "neutral" }); return; }
    const n = new Date(); setSessionDate(`${n.getFullYear()}-${String(n.getMonth()+1).padStart(2,"0")}-${String(n.getDate()).padStart(2,"0")}`); setSessionTopic("");
    setCreatingSession(true); setSelectedSessionId(null); setAttendance({}); setNotice({ text: "Mark each student, then save.", tone: "neutral" });
  };

  const openMaterial = (type: "notes" | "assignment" | "announcement", assignmentId?: string) => {
    if (type === "assignment") { if (assignmentId) router.push(`/teacher/submissions/${subject.id}/${assignmentId}`); return; }
    router.push(`/teacher/upload/${subject.id}/${type}`);
  };

  const saveComment = async (enrollmentId: string) => {
    if (!activeAccount) return;
    setCommentSavingId(enrollmentId);
    setNotice(null);
    try {
      const raw = commentDrafts[enrollmentId];
      const comment = (raw ?? commentRows.find((item) => item.enrollmentId === enrollmentId)?.comment ?? "").trim();
      await request(activeAccount.user.id, `/enrollments/${enrollmentId}/comment`, { method: "PUT", body: { comment: comment || null } });
      setNotice({ text: comment ? "Comment saved." : "Comment cleared.", tone: "success" });
      await reload();
    } catch (error) {
      setNotice({ text: error instanceof Error ? error.message : "Could not save comment.", tone: "neutral" });
    } finally {
      setCommentSavingId(null);
    }
  };

  const downloadFile = async (fileId: string | null | undefined, fallbackName: string) => {
    if (!activeAccount || !fileId) { setNotice({ text: "No file attached.", tone: "neutral" }); return; }
    try {
      const data = await request<{ url: string }>(activeAccount.user.id, `/files/${fileId}/download`);
      await Linking.openURL(data.url);
    } catch (error) {
      setNotice({ text: error instanceof Error ? error.message : `Could not download ${fallbackName}.`, tone: "neutral" });
    }
  };

  const deleteMaterial = (materialId: string, title: string) => {
    if (!activeAccount) return;
    Alert.alert("Delete file", `Delete "${title}"?`, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: async () => {
        try {
          await request(activeAccount.user.id, `/materials/${materialId}`, { method: "DELETE" });
          setNotice({ text: `"${title}" deleted.`, tone: "success" });
          await reload();
        } catch (error) {
          setNotice({ text: error instanceof Error ? error.message : "Could not delete material.", tone: "neutral" });
        }
      } },
    ]);
  };

  return (
    <Screen>
      <DetailHeader
        title={subject.displayName}
        subtitle={`${subject.term} • ${subject.studentsCount} Enrolled Students`}
        onBack={goBack}
        right={<Badge label={tab} tone="neutral" />}
      />
      <UnderlineTabs
        tabs={[...TABS]}
        value={tab}
        onChange={(next) => setTab(next as TeacherTab)}
      />
      {notice ? <Notice text={notice.text} tone={notice.tone} /> : null}

      {tab === "Content" ? (
        <View style={styles.stack}>
          <View style={styles.accessPill}>
            <Text style={styles.accessPillText}>
              Student Access {accessOpen ? "Open" : "Closed"}
            </Text>
            <Toggle
              value={accessOpen}
              onChange={(value) => void updateAccess(value)}
            />
          </View>

          <Button
            label="Subject Settings"
            icon="settings-outline"
            variant="secondary"
            size="sm"
            onPress={() => router.push(`/teacher/settings/${subject.id}`)}
            style={styles.selfStart}
          />

          <View style={styles.statsList}>
            <Card style={styles.statCard}>
              <Text style={styles.statNumber}>{subject.studentsCount}</Text>
              <Text style={styles.statLabel}>Enrolled Students</Text>
            </Card>
            <Card style={styles.statCard}>
              <Text style={styles.statNumber}>
                {subject.classAverage.toFixed(1)}%
              </Text>
              <Text style={styles.statLabel}>Class Average Grade</Text>
            </Card>
            <Card style={styles.statCard}>
              <Text style={styles.statNumber}>
                {subject.assessmentsCount}
              </Text>
              <Text style={styles.statLabel}>Total Assessments</Text>
            </Card>
          </View>

          <SectionHeading title="Subject Materials & Updates" />
          <View style={styles.list}>
            {materials.length ? (
              materials.map((material) => {
                const tone = subjectTones[material.tone];
                const icon =
                  material.type === "notes"
                    ? "document-text-outline"
                    : material.type === "assignment"
                      ? "clipboard-outline"
                      : "megaphone-outline";
                return (
                  <Card key={material.id} style={styles.materialCard}>
                    <View
                      style={[
                        styles.materialIcon,
                        { backgroundColor: tone.bg },
                      ]}
                    >
                      <Ionicons name={icon} size={20} color={tone.fg} />
                    </View>
                    <View style={styles.materialCopy}>
                      <Text style={styles.materialTitle}>{material.title}</Text>
                      <Text style={styles.materialMeta}>{material.meta}</Text>
                      {material.fileId ? (
                        <View style={styles.inlineActions}>
                          <Pressable onPress={() => void downloadFile(material.fileId, material.title)}><Text style={styles.linkAction}>Download</Text></Pressable>
                          <Pressable onPress={() => void deleteMaterial(material.id, material.title)}><Text style={styles.linkDanger}>Delete</Text></Pressable>
                        </View>
                      ) : null}
                    </View>
                    <Button
                      label={material.actionLabel}
                      size="sm"
                      variant={
                        material.actionLabel === "Review"
                          ? "primary"
                          : "secondary"
                      }
                      onPress={() =>
                        openMaterial(material.type, material.assignmentId)
                      }
                    />
                  </Card>
                );
              })
            ) : (
              <EmptyState
                icon="documents-outline"
                title="No materials yet"
                message="Upload notes, assignments, or announcements for this subject."
              />
            )}
          </View>
        </View>
      ) : null}

      {tab === "Grades" ? (
        <View style={styles.stack}>
          <Button
            label="Edit Grades"
            icon="pencil-outline"
            onPress={() => router.push(`/teacher/grade-select/${subject.id}`)}
            style={styles.selfStart}
          />

          {selectedAssessment ? (
            <>
              <View style={styles.assessmentRow}>
                <Text style={styles.assessmentLabel}>Assessment</Text>
                <FilterChips
                  options={assessments.map(
                    (item) => `${item.title} (${item.maxScore} pts)`,
                  )}
                  value={`${selectedAssessment.title} (${selectedAssessment.maxScore} pts)`}
                  onChange={(value) => {
                    const found = assessments.find(
                      (item) => `${item.title} (${item.maxScore} pts)` === value,
                    );
                    if (found) setSelectedAssessmentId(found.id);
                  }}
                />
              </View>
              <Badge
                label={`Class Average: ${selectedAssessment.classAverage.toFixed(1)}%`}
                tone="neutral"
              />
              <View style={styles.list}>
                {roster.map((student) => {
                  const score =
                    selectedAssessment.scores[student.id] ?? null;
                  const letter =
                    score === null
                      ? null
                      : letterForScore(score, selectedAssessment.maxScore);
                  return (
                    <Card key={student.id} style={styles.rosterCard}>
                      <Avatar initials={student.initials} />
                      <View style={styles.rosterCopy}>
                        <Text style={styles.rosterName}>{student.name}</Text>
                        <Text style={styles.rosterMeta}>
                          ID #{student.directoryId}
                        </Text>
                      </View>
                      <View style={styles.scoreBlock}>
                        <Text style={styles.scoreText}>
                          {score === null ? "–" : score} /{" "}
                          {selectedAssessment.maxScore}
                        </Text>
                        <Badge
                          label={letter ?? "Not graded"}
                          tone={letter?.startsWith("A") ? "success" : "neutral"}
                        />
                      </View>
                    </Card>
                  );
                })}
              </View>
            </>
          ) : (
            <EmptyState
              icon="create-outline"
              title="No assessments yet"
              message="Create your first assessment to start entering grades."
            />
          )}
        </View>
      ) : null}

      {tab === "Attendance" ? (
        <View style={styles.stack}>
          {!creatingSession && !selectedSession ? (
            <>
              <Button label="Record new session" icon="add-outline" onPress={() => { setCreatingSession(true); setSelectedSessionId(null); setAttendance({}); }} style={styles.selfStart} />
              <View style={styles.list}>
                {sessions.length ? sessions.map((session) => (
                  <Pressable key={session.id} onPress={() => { setCreatingSession(false); setSelectedSessionId(session.id); }}>
                    <Card style={styles.materialCard}>
                      <View style={styles.materialCopy}>
                        <Text style={styles.materialTitle}>Session {session.sessionNumber} • {session.topic}</Text>
                        <Text style={styles.materialMeta}>{new Date(`${session.date}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })}</Text>
                      </View>
                      <Badge label={`${session.present}P ${session.late}L ${session.absent}A ${session.excused}E`} tone="neutral" />
                    </Card>
                  </Pressable>
                )) : <EmptyState icon="calendar-outline" title="No attendance sessions yet" message="Record the first session to start tracking attendance." />}
              </View>
            </>
          ) : (
            <>
              <View style={styles.summaryBadges}>
                <Button label={savingAttendance ? "Saving…" : "Save"} icon="checkmark-outline" disabled={savingAttendance} onPress={() => void saveAttendance()} />
                <Button label="Back" variant="secondary" onPress={() => { setCreatingSession(false); setSelectedSessionId(null); }} />
              </View>
              <Text style={styles.sessionHeading}>{creatingSession ? "New session" : `Session ${selectedSession?.sessionNumber}`}</Text>
              {creatingSession ? (
                <View style={styles.sessionForm}>
                  <Field label="Session date (YYYY-MM-DD)" value={sessionDate} onChangeText={setSessionDate} placeholder="2026-06-10" />
                  <Field label="Topic (optional)" value={sessionTopic} onChangeText={setSessionTopic} placeholder="Class session" />
                </View>
              ) : null}
              <Text style={styles.sessionHint}>Tap a status to cycle Present, Late, Absent, Excused.</Text>
              <View style={styles.summaryBadges}>
                <Badge label={`${presentCount} Present`} tone="success" />
                <Badge label={`${lateCount} Late`} tone="warning" />
                <Badge label={`${absentCount} Absent`} tone="danger" />
                <Badge label={`${excusedCount} Excused`} tone="neutral" />
              </View>
              <View style={styles.list}>
                {enrollments.map((enrollment) => {
                  const student = roster.find((item) => item.id === enrollment.studentId);
                  if (!student) return null;
                  const status = attendance[enrollment.id] ?? "Not recorded";
                  return (
                    <Card key={enrollment.id} style={styles.rosterCard}>
                      <Avatar initials={student.initials} />
                      <View style={styles.rosterCopy}>
                        <Text style={styles.rosterName}>{student.name}</Text>
                        <Text style={styles.rosterMeta}>ID #{student.directoryId}</Text>
                      </View>
                      <Pressable onPress={() => cycleAttendance(enrollment.id)}>
                        <Badge label={status} tone={status === "Present" ? "success" : status === "Late" ? "warning" : status === "Absent" ? "danger" : "neutral"} />
                      </Pressable>
                    </Card>
                  );
                })}
              </View>
            </>
          )}
        </View>
      ) : null}

      {tab === "Announcements" ? (
        <View style={styles.stack}>
          <Button label="Post announcement" icon="megaphone-outline" size="sm" variant="secondary" onPress={() => router.push(`/teacher/upload/${subject.id}/announcement`)} style={styles.selfStart} />
          <View style={styles.list}>
            {announcements.length ? announcements.map((announcement) => (
              <Pressable key={announcement.id} onPress={() => setAnnouncementOpen(announcement)}>
                <Card style={styles.materialCard}>
                  <View style={[styles.materialIcon, { backgroundColor: subjectTones.orange.bg }]}>
                    <Ionicons name="megaphone-outline" size={20} color={subjectTones.orange.fg} />
                  </View>
                  <View style={styles.materialCopy}>
                    <Text style={styles.materialTitle}>{announcement.title}</Text>
                    <Text style={styles.materialMeta} numberOfLines={2}>{announcement.body}</Text>
                  </View>
                </Card>
              </Pressable>
            )) : <EmptyState icon="megaphone-outline" title="No announcements yet" message="Post the first announcement for this subject." />}
          </View>
        </View>
      ) : null}

      {tab === "Comments" ? (
        <View style={styles.stack}>
          <SectionHeading title="Subject comments" meta="Visible to the student, assigned teachers, and admins" />
          <View style={styles.list}>
            {commentRows.length ? commentRows.map((comment) => {
              const draft = commentDrafts[comment.enrollmentId] ?? comment.comment ?? "";
              return (
                <Card key={comment.enrollmentId} style={styles.commentCard}>
                  <Text style={styles.rosterName}>{comment.studentName}</Text>
                  <Text style={styles.rosterMeta}>ID #{comment.directoryId}</Text>
                  <TextInput
                    style={styles.commentInput}
                    value={draft}
                    onChangeText={(value) => setCommentDrafts((prev) => ({ ...prev, [comment.enrollmentId]: value }))}
                    placeholder="Add a comment for this student"
                    multiline
                  />
                  <View style={styles.commentActions}>
                    <Text style={styles.commentMetaText}>{comment.authorName ? `Last by ${comment.authorName}` : "No comment yet"}</Text>
                    <Button label={commentSavingId === comment.enrollmentId ? "Saving…" : "Save comment"} size="sm" variant="secondary" disabled={commentSavingId === comment.enrollmentId} onPress={() => void saveComment(comment.enrollmentId)} />
                  </View>
                </Card>
              );
            }) : <EmptyState icon="chatbubble-outline" title="No enrolled students" message="Enroll students before leaving subject comments." />}
          </View>
        </View>
      ) : null}

      <Modal visible={!!announcementOpen} transparent animationType="fade" onRequestClose={() => setAnnouncementOpen(null)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setAnnouncementOpen(null)}>
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <Text style={styles.modalTitle}>{announcementOpen?.title}</Text>
            <Text style={styles.modalMeta}>{announcementOpen ? new Date(announcementOpen.createdAt).toLocaleString() : ""}</Text>
            <Text style={styles.modalBody}>{announcementOpen?.body}</Text>
            <Button label="Close" variant="secondary" onPress={() => setAnnouncementOpen(null)} />
          </Pressable>
        </Pressable>
      </Modal>

      <View style={styles.plusWrap}>
        <RoundIconButton
          icon="add"
          variant="dark"
          size={52}
          onPress={openPlusAction}
          accessibilityLabel="Add item"
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: spacing.md,
  },
  selfStart: {
    alignSelf: "flex-start",
  },
  accessPill: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    alignSelf: "flex-start",
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    paddingLeft: spacing.md,
    paddingRight: 6,
    paddingVertical: 6,
    minWidth: 238,
  },
  accessPillText: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.text,
  },
  statsList: {
    gap: spacing.sm,
  },
  statCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.md,
  },
  statNumber: {
    fontSize: 28,
    lineHeight: 32,
    fontWeight: "800",
    letterSpacing: -0.7,
    color: colors.text,
    minWidth: 78,
  },
  statLabel: {
    ...typography.muted,
    flex: 1,
    fontSize: 13,
  },
  list: {
    gap: spacing.sm,
  },
  materialCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  materialIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  materialCopy: {
    flex: 1,
    gap: 3,
  },
  materialTitle: {
    ...typography.cardTitle,
  },
  materialMeta: {
    ...typography.muted,
    fontSize: 12,
  },
  assessmentRow: {
    gap: spacing.xs,
  },
  assessmentLabel: {
    ...typography.small,
  },
  rosterCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  rosterCopy: {
    flex: 1,
    gap: 2,
  },
  rosterName: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.text,
  },
  rosterMeta: {
    ...typography.muted,
    fontSize: 12,
  },
  scoreBlock: {
    alignItems: "flex-end",
    gap: 4,
  },
  scoreText: {
    fontSize: 15,
    fontWeight: "800",
    color: colors.text,
  },
  sessionHeader: {
    gap: 2,
  },
  sessionHeading: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.text,
  },
  sessionHint: {
    ...typography.muted,
    fontSize: 12,
  },
  summaryBadges: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
  },
  plusWrap: {
    alignItems: "flex-end",
    marginTop: -spacing.xs,
    marginBottom: spacing.sm,
  },
  inlineActions: { flexDirection: "row", gap: 12, marginTop: 4 },
  linkAction: { fontSize: 12, fontWeight: "700", color: colors.text },
  linkDanger: { fontSize: 12, fontWeight: "700", color: "#b42318" },
  commentCard: { gap: 8 },
  commentInput: { minHeight: 72, borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: 10, fontSize: 13, color: colors.text, backgroundColor: colors.surface, textAlignVertical: "top" },
  commentActions: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" },
  commentMetaText: { ...typography.muted, fontSize: 12, flex: 1 },
  sessionForm: { gap: spacing.sm },
  modalBackdrop: { flex: 1, backgroundColor: "rgba(11,11,12,0.42)", justifyContent: "center", padding: spacing.lg },
  modalCard: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm },
  modalTitle: { fontSize: 20, fontWeight: "800", color: colors.text },
  modalMeta: { ...typography.muted, fontSize: 12 },
  modalBody: { fontSize: 14, lineHeight: 21, color: colors.text },
});

import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import {
  currentTeacher,
  getSubject,
  teacherAssignedSubjectIds,
} from "@tuition/shared";
import {
  BrandHeader,
  Button,
  Card,
  Notice,
  PageTitle,
  Screen,
  SubjectIconTile,
  Toggle,
} from "../../../components/ui";
import { colors, spacing, typography } from "../../../theme";

export default function TeacherSubjectsScreen() {
  const router = useRouter();
  const initialAccess = Object.fromEntries(
    teacherAssignedSubjectIds.map((id) => [
      id,
      getSubject(id).status === "open",
    ]),
  ) as Record<string, boolean>;
  const [access, setAccess] = useState<Record<string, boolean>>(initialAccess);
  const [notice, setNotice] = useState<string | null>(null);

  const subjects = teacherAssignedSubjectIds.map(getSubject);

  const toggleAccess = (subjectId: string, value: boolean) => {
    setAccess((prev) => ({ ...prev, [subjectId]: value }));
    const subject = getSubject(subjectId);
    setNotice(
      `Student access ${value ? "opened" : "closed"} for ${subject.displayName}.`,
    );
  };

  return (
    <Screen>
      <BrandHeader right="avatar" />
      <PageTitle
        title="My Subjects"
        subtitle={`Manage student access and batches taught by ${currentTeacher.name}`}
      />
      {notice ? <Notice text={notice} /> : null}
      <View style={styles.list}>
        {subjects.map((subject) => {
          const isOpen = access[subject.id];
          return (
            <Card key={subject.id} style={styles.card}>
              <View style={styles.topRow}>
                <SubjectIconTile icon={subject.icon} color={subject.color} />
                <View style={styles.copy}>
                  <Text style={styles.title}>{subject.displayName}</Text>
                  <Text style={styles.meta}>
                    {subject.term} • {subject.studentsCount} Students enrolled
                  </Text>
                </View>
              </View>
              <View style={styles.bottomRow}>
                <View style={styles.accessRow}>
                  <Text
                    style={[
                      styles.accessLabel,
                      !isOpen && styles.accessLabelClosed,
                    ]}
                  >
                    Access {isOpen ? "Open" : "Closed"}
                  </Text>
                  <Toggle
                    value={isOpen}
                    onChange={(next) => toggleAccess(subject.id, next)}
                  />
                </View>
                <Button
                  label="Manage"
                  size="sm"
                  onPress={() => router.push(`/teacher/subject/${subject.id}`)}
                />
              </View>
            </Card>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: spacing.sm,
  },
  card: {
    gap: spacing.md,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  copy: {
    flex: 1,
    gap: 3,
  },
  title: {
    ...typography.cardTitle,
  },
  meta: {
    ...typography.muted,
    fontSize: 12.5,
  },
  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  accessRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  accessLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.text,
  },
  accessLabelClosed: {
    color: colors.muted,
  },
});

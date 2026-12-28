import { StyleSheet, Text, View } from "react-native";
import {
  BrandHeader,
  Card,
  Notice,
  PageTitle,
  Screen,
  SectionHeading,
} from "../../components/ui";
import { WorkspaceGate } from "../../components/WorkspaceGate";
import { useWorkspaceSnapshot } from "../../context/WorkspaceContext";
import { colors, spacing, typography } from "../../theme";

export default function AdminHomeScreen() {
  return (
    <WorkspaceGate role="admin">
      <AdminHomeContent />
    </WorkspaceGate>
  );
}

function AdminHomeContent() {
  const snapshot = useWorkspaceSnapshot();
  const adminName = snapshot.admin?.name ?? snapshot.account.fullName;
  const facultyCount = snapshot.directoryPeople.filter(
    (person) => person.role === "Faculty",
  ).length;
  const studentCount = snapshot.directoryPeople.filter(
    (person) => person.role === "Student",
  ).length;

  return (
    <Screen>
      <BrandHeader right="avatar" />
      <PageTitle
        title={`Hello, ${adminName.split(" ")[0]}!`}
        subtitle="School administration workspace"
      />

      <Card style={styles.heroCard}>
        <Text style={styles.heroText}>
          You are signed in to the mobile admin view.
        </Text>
        <Text style={styles.heroSubtext}>
          Use the Klas web console for full instance, people, and assignment
          management.
        </Text>
      </Card>

      <SectionHeading title="School Overview" />
      <View style={styles.metrics}>
        <Card style={styles.metricCard}>
          <Text style={styles.metricNumber}>{snapshot.subjects.length}</Text>
          <Text style={styles.metricLabel}>Subject Instances</Text>
        </Card>
        <Card style={styles.metricCard}>
          <Text style={styles.metricNumber}>{facultyCount}</Text>
          <Text style={styles.metricLabel}>Faculty</Text>
        </Card>
        <Card style={styles.metricCard}>
          <Text style={styles.metricNumber}>{studentCount}</Text>
          <Text style={styles.metricLabel}>Students</Text>
        </Card>
      </View>

      <Notice
        text="Use the account pill or avatar to add or switch accounts."
        tone="neutral"
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    gap: spacing.xs,
    paddingVertical: spacing.lg,
  },
  heroText: {
    ...typography.section,
    fontSize: 19,
  },
  heroSubtext: {
    ...typography.muted,
  },
  metrics: {
    gap: spacing.sm,
  },
  metricCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  metricNumber: {
    fontSize: 30,
    lineHeight: 34,
    fontWeight: "800",
    letterSpacing: -0.8,
    color: colors.text,
    minWidth: 56,
  },
  metricLabel: {
    ...typography.muted,
    flex: 1,
    fontSize: 13,
  },
});

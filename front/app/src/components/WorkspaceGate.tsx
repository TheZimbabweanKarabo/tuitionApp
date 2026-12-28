import { type ReactNode } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { Redirect } from "expo-router";
import type { AccountRole } from "@tuition/shared";
import { useAuth } from "../context/AuthContext";
import { useWorkspace } from "../context/WorkspaceContext";
import { roleHome } from "../lib/role";
import { colors, spacing, typography } from "../theme";
import { BrandHeader, Button, Card, Screen } from "./ui";

export function WorkspaceGate({
  role,
  children,
}: {
  role: AccountRole;
  children: ReactNode;
}) {
  const { activeAccount } = useAuth();
  const { snapshot, loading, error, reload } = useWorkspace();

  if (!activeAccount) {
    return <Redirect href="/login" />;
  }
  if (activeAccount.user.role !== role) {
    return <Redirect href={roleHome[activeAccount.user.role]} />;
  }

  if (error && !snapshot) {
    return (
      <Screen>
        <BrandHeader right="none" />
        <Card style={styles.stateCard}>
          <Text style={styles.title}>Could not load your workspace</Text>
          <Text style={styles.message}>{error}</Text>
          <Button label="Try Again" onPress={() => void reload()} />
        </Card>
      </Screen>
    );
  }

  if (loading || !snapshot) {
    return (
      <Screen>
        <BrandHeader right="none" />
        <View style={styles.loading}>
          <ActivityIndicator size="small" color={colors.ink} />
          <Text style={styles.message}>Loading your workspace…</Text>
        </View>
      </Screen>
    );
  }

  return <>{children}</>;
}

const styles = StyleSheet.create({
  loading: {
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.xxl,
  },
  stateCard: {
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.xl,
  },
  title: {
    ...typography.section,
    textAlign: "center",
  },
  message: {
    ...typography.muted,
    textAlign: "center",
  },
});

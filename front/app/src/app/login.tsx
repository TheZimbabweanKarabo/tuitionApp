import Ionicons from "@expo/vector-icons/Ionicons";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { AccountRole } from "@tuition/shared";
import {
  Avatar,
  Button,
  Card,
  Field,
  Notice,
  PageTitle,
  Screen,
  SectionHeading,
} from "../components/ui";
import { useAuth, type AccountSession } from "../context/AuthContext";
import { roleHome, roleLabels } from "../lib/role";
import { colors, radius, spacing, typography } from "../theme";

const demoAccounts: Array<{
  role: AccountRole;
  name: string;
  email: string;
  password: string;
  icon: keyof typeof Ionicons.glyphMap;
}> = [
  {
    role: "student",
    name: "Alex Rivera",
    email: "alex.rivera@klas.edu",
    password: "KlasStudent123!",
    icon: "school-outline",
  },
  {
    role: "teacher",
    name: "Dr. Elena Vance",
    email: "elena.vance@klas.edu",
    password: "KlasTeacher123!",
    icon: "people-outline",
  },
  {
    role: "admin",
    name: "Jordan Mercer",
    email: "jordan.mercer@klas.edu",
    password: "KlasAdmin123!",
    icon: "shield-checkmark-outline",
  },
];

export default function LoginScreen() {
  const router = useRouter();
  const { accounts, activeAccount, login, switchAccount } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const useDemoAccount = (account: (typeof demoAccounts)[number]) => {
    setEmail(account.email);
    setPassword(account.password);
    setError(null);
  };

  const submit = async () => {
    if (!email.trim() || !password) {
      setError("Enter your email and password to continue.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const account = await login(email.trim(), password);
      router.replace(roleHome[account.user.role]);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Could not sign in.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const openSavedAccount = (account: AccountSession) => {
    switchAccount(account.user.id);
    router.replace(roleHome[account.user.role]);
  };

  return (
    <Screen keyboardAware contentStyle={styles.screenContent}>
      <View style={styles.brandRow}>
        <View style={styles.brandMark}>
          <Text style={styles.brandMarkText}>K.</Text>
        </View>
        <Text style={styles.brandName}>Klas</Text>
      </View>

      <PageTitle
        title="Welcome back"
        subtitle="Sign in to your classes, grading, and school workspace."
      />

      {activeAccount ? (
        <Button
          label={`Back to ${roleLabels[activeAccount.user.role]} workspace`}
          variant="secondary"
          icon="arrow-back-outline"
          onPress={() => router.replace(roleHome[activeAccount.user.role])}
        />
      ) : null}

      {error ? <Notice text={error} tone="neutral" /> : null}

      <Card style={styles.formCard}>
        <Field
          label="Email"
          value={email}
          onChangeText={setEmail}
          placeholder="you@klas.edu"
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          textContentType="emailAddress"
        />
        <Field
          label="Password"
          value={password}
          onChangeText={setPassword}
          placeholder="Enter your password"
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          textContentType="password"
        />
        <Button
          label={submitting ? "Signing in…" : "Sign In"}
          size="lg"
          disabled={submitting}
          onPress={() => void submit()}
        />
      </Card>

      {accounts.length ? (
        <View style={styles.section}>
          <SectionHeading title="Saved accounts" />
          <View style={styles.list}>
            {accounts.map((account) => (
              <Pressable
                key={account.user.id}
                accessibilityRole="button"
                onPress={() => openSavedAccount(account)}
                style={({ pressed }) => [
                  styles.savedAccount,
                  pressed && styles.pressed,
                ]}
              >
                <Avatar initials={account.initials} variant="dark" size={38} />
                <View style={styles.savedCopy}>
                  <Text style={styles.savedName} numberOfLines={1}>
                    {account.user.fullName}
                  </Text>
                  <Text style={styles.savedMeta} numberOfLines={1}>
                    {roleLabels[account.user.role]} • {account.user.email}
                  </Text>
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={colors.muted}
                />
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}

      <View style={styles.section}>
        <SectionHeading title="Demo accounts" meta="Tap to fill" />
        <View style={styles.list}>
          {demoAccounts.map((account) => (
            <Pressable
              key={account.email}
              accessibilityRole="button"
              onPress={() => useDemoAccount(account)}
              style={({ pressed }) => [
                styles.demoAccount,
                pressed && styles.pressed,
              ]}
            >
              <View style={styles.demoIcon}>
                <Ionicons
                  name={account.icon}
                  size={19}
                  color={colors.text}
                />
              </View>
              <View style={styles.demoCopy}>
                <Text style={styles.demoRole}>
                  {roleLabels[account.role]} · {account.name}
                </Text>
                <Text style={styles.demoEmail} numberOfLines={1}>
                  {account.email}
                </Text>
              </View>
              <Text style={styles.fillLabel}>Use</Text>
            </Pressable>
          ))}
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screenContent: {
    gap: spacing.lg,
    paddingTop: spacing.xl,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  brandMark: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: colors.ink,
    alignItems: "center",
    justifyContent: "center",
  },
  brandMarkText: {
    color: colors.white,
    fontSize: 19,
    fontWeight: "800",
    letterSpacing: -0.8,
  },
  brandName: {
    fontSize: 18,
    fontWeight: "800",
    letterSpacing: -0.4,
    color: colors.text,
  },
  formCard: {
    gap: spacing.md,
  },
  section: {
    gap: spacing.sm,
  },
  list: {
    gap: spacing.sm,
  },
  savedAccount: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.sm,
  },
  savedCopy: {
    flex: 1,
    gap: 2,
  },
  savedName: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.text,
  },
  savedMeta: {
    ...typography.muted,
    fontSize: 12,
  },
  demoAccount: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.sm,
  },
  demoIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  demoCopy: {
    flex: 1,
    gap: 2,
  },
  demoRole: {
    fontSize: 13.5,
    fontWeight: "700",
    color: colors.text,
  },
  demoEmail: {
    ...typography.muted,
    fontSize: 12,
  },
  fillLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.muted,
  },
  pressed: {
    opacity: 0.74,
  },
});

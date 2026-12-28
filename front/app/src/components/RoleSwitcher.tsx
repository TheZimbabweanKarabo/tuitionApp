import Ionicons from "@expo/vector-icons/Ionicons";
import { type ComponentProps, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import type { AccountRole } from "@tuition/shared";
import { useAuth } from "../context/AuthContext";
import { roleHome, roleLabels } from "../lib/role";
import { colors, radius, spacing } from "../theme";

export type IconName = ComponentProps<typeof Ionicons>["name"];

const roleIcons: Record<AccountRole, IconName> = {
  student: "school-outline",
  teacher: "people-outline",
  admin: "shield-checkmark-outline",
};

export function RolePill({
  role,
  onChange,
}: {
  role: AccountRole;
  onChange: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Switch account"
      onPress={onChange}
      style={({ pressed }) => [styles.pill, pressed && styles.pressed]}
    >
      <Text style={styles.pillText}>{roleLabels[role]}</Text>
      <Ionicons name="chevron-down" size={13} color={colors.muted} />
    </Pressable>
  );
}

export function RoleSwitcherModal({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const { accounts, activeAccount, switchAccount, logout } = useAuth();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  const selectAccount = (userId: string) => {
    if (userId === activeAccount?.user.id) {
      onClose();
      return;
    }
    const target = accounts.find((account) => account.user.id === userId);
    if (!target) return;
    switchAccount(userId);
    onClose();
    router.replace(roleHome[target.user.role]);
  };

  const addAccount = () => {
    onClose();
    router.push("/login?add=1");
  };

  const signOut = async () => {
    if (!activeAccount || signingOut) return;
    setSigningOut(true);
    const currentId = activeAccount.user.id;
    const remaining = accounts.filter(
      (account) => account.user.id !== currentId,
    );
    try {
      await logout(currentId);
      onClose();
      const next = remaining[0];
      router.replace(next ? roleHome[next.user.role] : "/login");
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={() => undefined}>
          <View style={styles.sheetHeader}>
            <View style={styles.headerCopy}>
              <Text style={styles.sheetTitle}>Accounts</Text>
              <Text style={styles.sheetSubtitle}>
                Switch between signed-in Klas accounts.
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close account switcher"
              onPress={onClose}
              style={styles.closeButton}
            >
              <Ionicons name="close" size={20} color={colors.text} />
            </Pressable>
          </View>

          <View style={styles.accountList}>
            {accounts.map((account) => {
              const active = account.user.id === activeAccount?.user.id;
              const role = account.user.role;
              return (
                <Pressable
                  key={account.user.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => selectAccount(account.user.id)}
                  style={({ pressed }) => [
                    styles.accountOption,
                    active && styles.accountOptionActive,
                    pressed && styles.pressed,
                  ]}
                >
                  <View
                    style={[
                      styles.accountAvatar,
                      active && styles.accountAvatarActive,
                    ]}
                  >
                    {active ? (
                      <Text style={styles.accountAvatarText}>
                        {account.initials}
                      </Text>
                    ) : (
                      <Ionicons
                        name={roleIcons[role]}
                        size={19}
                        color={colors.text}
                      />
                    )}
                  </View>
                  <View style={styles.accountCopy}>
                    <Text style={styles.accountName} numberOfLines={1}>
                      {account.user.fullName}
                    </Text>
                    <Text style={styles.accountMeta} numberOfLines={1}>
                      {roleLabels[role]} • {account.user.email}
                    </Text>
                  </View>
                  {active ? (
                    <Ionicons
                      name="checkmark-circle"
                      size={22}
                      color={colors.ink}
                    />
                  ) : (
                    <Ionicons
                      name="ellipse-outline"
                      size={22}
                      color={colors.borderStrong}
                    />
                  )}
                </Pressable>
              );
            })}
          </View>

          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              onPress={addAccount}
              style={({ pressed }) => [
                styles.actionButton,
                pressed && styles.pressed,
              ]}
            >
              <Ionicons name="add-circle-outline" size={18} color={colors.text} />
              <Text style={styles.actionText}>Add another account</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={signingOut}
              onPress={() => void signOut()}
              style={({ pressed }) => [
                styles.actionButton,
                styles.signOutButton,
                pressed && styles.pressed,
              ]}
            >
              {signingOut ? (
                <ActivityIndicator size="small" color={colors.danger} />
              ) : (
                <Ionicons
                  name="log-out-outline"
                  size={18}
                  color={colors.danger}
                />
              )}
              <Text style={[styles.actionText, styles.signOutText]}>
                Sign out of this account
              </Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
  },
  pillText: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.text,
  },
  pressed: {
    opacity: 0.72,
  },
  backdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: "flex-end",
    padding: spacing.md,
  },
  sheet: {
    backgroundColor: colors.paper,
    borderRadius: radius.xl,
    padding: spacing.lg,
    gap: spacing.lg,
  },
  sheetHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: spacing.md,
  },
  headerCopy: {
    flex: 1,
  },
  sheetTitle: {
    fontSize: 22,
    lineHeight: 27,
    fontWeight: "700",
    letterSpacing: -0.4,
    color: colors.text,
  },
  sheetSubtitle: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "500",
    color: colors.muted,
    marginTop: 2,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  accountList: {
    gap: spacing.sm,
  },
  accountOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  accountOptionActive: {
    borderColor: colors.ink,
    backgroundColor: colors.surface,
  },
  accountAvatar: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  accountAvatarActive: {
    backgroundColor: colors.ink,
  },
  accountAvatarText: {
    color: colors.white,
    fontSize: 13,
    fontWeight: "700",
  },
  accountCopy: {
    flex: 1,
    gap: 2,
  },
  accountName: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.text,
  },
  accountMeta: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: "500",
    color: colors.muted,
  },
  actions: {
    gap: spacing.xs,
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  signOutButton: {
    backgroundColor: colors.dangerSoft,
  },
  actionText: {
    fontSize: 13.5,
    fontWeight: "700",
    color: colors.text,
  },
  signOutText: {
    color: colors.danger,
  },
});

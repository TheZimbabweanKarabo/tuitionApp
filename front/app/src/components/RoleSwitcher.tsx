import Ionicons from "@expo/vector-icons/Ionicons";
import { type ComponentProps } from "react";
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { useDemoRole, type MobileDemoRole } from "../context/DemoRoleContext";
import { colors, radius, spacing } from "../theme";

export type IconName = ComponentProps<typeof Ionicons>["name"];

const roleOptions: Array<{
  value: MobileDemoRole;
  label: string;
  description: string;
  icon: IconName;
}> = [
  {
    value: "student",
    label: "Student",
    description: "Alex Rivera · My grades, subjects & assignments",
    icon: "school-outline",
  },
  {
    value: "teacher",
    label: "Teacher",
    description: "Dr. Elena Vance · Classes, grading & attendance",
    icon: "people-outline",
  },
];

export function RolePill({
  role,
  onChange,
}: {
  role: MobileDemoRole;
  onChange: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Switch demo role"
      onPress={onChange}
      style={({ pressed }) => [styles.pill, pressed && styles.pressed]}
    >
      <Text style={styles.pillText}>
        {role === "student" ? "Student" : "Teacher"}
      </Text>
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
  const { role, setRole } = useDemoRole();
  const router = useRouter();

  const selectRole = (next: MobileDemoRole) => {
    setRole(next);
    onClose();
    router.replace(next === "student" ? "/student/home" : "/teacher/home");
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
            <View>
              <Text style={styles.sheetTitle}>Demo role</Text>
              <Text style={styles.sheetSubtitle}>
                Preview the Klas workspace as each user.
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close role switcher"
              onPress={onClose}
              style={styles.closeButton}
            >
              <Ionicons name="close" size={20} color={colors.text} />
            </Pressable>
          </View>
          <View style={styles.roleList}>
            {roleOptions.map((option) => {
              const active = option.value === role;
              return (
                <Pressable
                  key={option.value}
                  accessibilityRole="button"
                  onPress={() => selectRole(option.value)}
                  style={({ pressed }) => [
                    styles.roleOption,
                    active && styles.roleOptionActive,
                    pressed && styles.pressed,
                  ]}
                >
                  <View
                    style={[
                      styles.roleIcon,
                      active && styles.roleIconActive,
                    ]}
                  >
                    <Ionicons
                      name={option.icon}
                      size={20}
                      color={active ? colors.white : colors.text}
                    />
                  </View>
                  <View style={styles.roleCopy}>
                    <Text style={styles.roleLabel}>{option.label}</Text>
                    <Text style={styles.roleDescription}>
                      {option.description}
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
  roleList: {
    gap: spacing.sm,
  },
  roleOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  roleOptionActive: {
    borderColor: colors.ink,
    backgroundColor: colors.surface,
  },
  roleIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  roleIconActive: {
    backgroundColor: colors.ink,
  },
  roleCopy: {
    flex: 1,
    gap: 2,
  },
  roleLabel: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.text,
  },
  roleDescription: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: "500",
    color: colors.muted,
  },
});

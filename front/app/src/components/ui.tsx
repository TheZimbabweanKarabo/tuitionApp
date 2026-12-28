import Ionicons from "@expo/vector-icons/Ionicons";
import { type ReactNode, useState } from "react";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { AccountRole, SubjectColor, SubjectIcon } from "@tuition/shared";
import { useAuth } from "../context/AuthContext";
import { roleLabels } from "../lib/role";
import {
  colors,
  radius,
  spacing,
  subjectTones,
  typography,
} from "../theme";
import { RolePill, RoleSwitcherModal, type IconName } from "./RoleSwitcher";

export type { IconName };

export const subjectIconMap: Record<SubjectIcon, IconName> = {
  calculator: "calculator-outline",
  sigma: "stats-chart-outline",
  cap: "school-outline",
  book: "book-outline",
  flask: "flask-outline",
  microscope: "leaf-outline",
  brain: "bulb-outline",
  code: "code-slash-outline",
};

export function Screen({
  children,
  scroll = true,
  keyboardAware = false,
  contentStyle,
  style,
}: {
  children: ReactNode;
  scroll?: boolean;
  keyboardAware?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={[styles.safe, style]}
    >
      {scroll ? (
        keyboardAware ? (
          <KeyboardAwareScrollView
            bottomOffset={24}
            contentContainerStyle={[styles.scrollContent, contentStyle]}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </KeyboardAwareScrollView>
        ) : (
          <ScrollView
            contentContainerStyle={[styles.scrollContent, contentStyle]}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>
        )
      ) : (
        <View style={[styles.flex, contentStyle]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

export function BrandHeader({
  right = "avatar",
  onRightPress,
}: {
  right?: "avatar" | "bell" | "none";
  onRightPress?: () => void;
}) {
  const { activeAccount } = useAuth();
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const role = activeAccount?.user.role ?? "student";
  const initials = activeAccount?.initials ?? "K";

  return (
    <>
      <View style={styles.brandHeader}>
        <View style={styles.brandLeft}>
          <View style={styles.brandMark}>
            <Text style={styles.brandMarkText}>K.</Text>
          </View>
          <RolePill role={role} onChange={() => setSwitcherOpen(true)} />
        </View>
        {right === "avatar" ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open account switcher"
            onPress={
              onRightPress ? onRightPress : () => setSwitcherOpen(true)
            }
            style={styles.headerAvatar}
          >
            <Text style={styles.headerAvatarText}>{initials}</Text>
          </Pressable>
        ) : right === "bell" ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Notifications"
            onPress={onRightPress}
            style={styles.bellButton}
          >
            <Ionicons
              name="notifications-outline"
              size={20}
              color={colors.text}
            />
            <View style={styles.bellDot} />
          </Pressable>
        ) : null}
      </View>
      <RoleSwitcherModal
        visible={switcherOpen}
        onClose={() => setSwitcherOpen(false)}
      />
    </>
  );
}

export function RoundIconButton({
  icon,
  onPress,
  size = 42,
  variant = "outline",
  accessibilityLabel,
}: {
  icon: IconName;
  onPress: () => void;
  size?: number;
  variant?: "outline" | "surface" | "dark";
  accessibilityLabel?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? icon}
      onPress={onPress}
      style={({ pressed }) => [
        styles.roundButton,
        { width: size, height: size, borderRadius: size / 2 },
        variant === "outline" && styles.roundButtonOutline,
        variant === "surface" && styles.roundButtonSurface,
        variant === "dark" && styles.roundButtonDark,
        pressed && styles.pressed,
      ]}
    >
      <Ionicons
        name={icon}
        size={Math.round(size * 0.46)}
        color={variant === "dark" ? colors.white : colors.text}
      />
    </Pressable>
  );
}

export function DetailHeader({
  title,
  subtitle,
  right,
  onBack,
  eyebrow,
}: {
  title: string;
  subtitle?: string;
  right?: ReactNode;
  onBack: () => void;
  eyebrow?: string;
}) {
  return (
    <View style={styles.detailHeader}>
      <RoundIconButton
        icon="arrow-back-outline"
        onPress={onBack}
        accessibilityLabel="Go back"
      />
      <View style={styles.detailCopy}>
        {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
        <Text style={styles.detailTitle}>{title}</Text>
        {subtitle ? (
          <Text style={styles.detailSubtitle}>{subtitle}</Text>
        ) : null}
      </View>
      {right ? <View style={styles.detailRight}>{right}</View> : null}
    </View>
  );
}

export function PageTitle({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <View style={styles.pageTitle}>
      <Text style={styles.pageTitleText}>{title}</Text>
      {subtitle ? <Text style={styles.pageSubtitle}>{subtitle}</Text> : null}
    </View>
  );
}

export function SectionHeading({
  title,
  meta,
  actionLabel,
  onAction,
}: {
  title: string;
  meta?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.sectionHeading}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {meta ? <Text style={styles.sectionMeta}>{meta}</Text> : null}
      {actionLabel && onAction ? (
        <Pressable onPress={onAction} hitSlop={8}>
          <Text style={styles.sectionAction}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function Card({
  children,
  style,
  tone = "surface",
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  tone?: "surface" | "paper";
}) {
  return (
    <View
      style={[
        styles.card,
        tone === "surface" ? styles.cardSurface : styles.cardPaper,
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function PressableCard({
  children,
  onPress,
  style,
}: {
  children: ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  if (!onPress) return <Card style={style}>{children}</Card>;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        styles.cardSurface,
        style,
        pressed && styles.cardPressed,
      ]}
    >
      {children}
    </Pressable>
  );
}

export function Button({
  label,
  onPress,
  variant = "primary",
  size = "md",
  icon,
  disabled = false,
  style,
}: {
  label: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "ghost" | "dangerSoft";
  size?: "sm" | "md" | "lg";
  icon?: IconName;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        size === "sm" && styles.buttonSm,
        size === "md" && styles.buttonMd,
        size === "lg" && styles.buttonLg,
        variant === "primary" && styles.buttonPrimary,
        variant === "secondary" && styles.buttonSecondary,
        variant === "ghost" && styles.buttonGhost,
        variant === "dangerSoft" && styles.buttonDangerSoft,
        disabled && styles.buttonDisabled,
        pressed && !disabled && styles.pressed,
        style,
      ]}
    >
      {icon ? (
        <Ionicons
          name={icon}
          size={size === "sm" ? 14 : 17}
          color={
            variant === "primary" ? colors.white : colors.text
          }
        />
      ) : null}
      <Text
        style={[
          styles.buttonText,
          size === "sm" && styles.buttonTextSm,
          variant === "primary" && styles.buttonTextPrimary,
          variant === "dangerSoft" && { color: colors.danger },
          variant === "ghost" && { color: colors.text },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function Badge({
  label,
  tone = "neutral",
}: {
  label: string;
  tone?: "success" | "warning" | "danger" | "neutral" | "dark";
}) {
  return (
    <View
      style={[
        styles.badge,
        tone === "success" && { backgroundColor: colors.successSoft },
        tone === "warning" && { backgroundColor: colors.warningSoft },
        tone === "danger" && { backgroundColor: colors.dangerSoft },
        tone === "neutral" && { backgroundColor: colors.surfaceMuted },
        tone === "dark" && { backgroundColor: colors.ink },
      ]}
    >
      <Text
        style={[
          styles.badgeText,
          tone === "success" && { color: colors.success },
          tone === "warning" && { color: colors.warning },
          tone === "danger" && { color: colors.danger },
          tone === "neutral" && { color: colors.muted },
          tone === "dark" && { color: colors.white },
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

export function Avatar({
  initials,
  size = 36,
  variant = "light",
}: {
  initials: string;
  size?: number;
  variant?: "light" | "dark";
}) {
  return (
    <View
      style={[
        styles.avatar,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
        },
        variant === "dark" ? styles.avatarDark : styles.avatarLight,
      ]}
    >
      <Text
        style={[
          styles.avatarText,
          { fontSize: Math.max(11, Math.round(size * 0.32)) },
          variant === "dark" && { color: colors.white },
        ]}
      >
        {initials}
      </Text>
    </View>
  );
}

export function SubjectIconTile({
  icon,
  color,
  size = 42,
}: {
  icon: SubjectIcon;
  color: SubjectColor;
  size?: number;
}) {
  const tone = subjectTones[color];
  return (
    <View
      style={[
        styles.subjectIconTile,
        {
          width: size,
          height: size,
          borderRadius: Math.round(size * 0.3),
          backgroundColor: tone.bg,
        },
      ]}
    >
      <Ionicons
        name={subjectIconMap[icon]}
        size={Math.round(size * 0.5)}
        color={tone.fg}
      />
    </View>
  );
}

export interface SubjectSelectorOption {
  id: string;
  label: string;
  icon: SubjectIcon;
  color: SubjectColor;
}

export function SubjectSelector({
  options,
  value,
  onChange,
  label = "Subject",
}: {
  options: SubjectSelectorOption[];
  value: string;
  onChange: (value: string) => void;
  label?: string;
}) {
  return (
    <View style={styles.subjectSelector}>
      <Text style={styles.subjectSelectorLabel}>{label}</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.subjectSelectorRow}
      >
        {options.map((option) => {
          const active = option.id === value;
          const tone = subjectTones[option.color];
          return (
            <Pressable
              key={option.id}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => onChange(option.id)}
              style={[
                styles.subjectChip,
                active ? styles.subjectChipActive : styles.subjectChipInactive,
              ]}
            >
              <View
                style={[
                  styles.subjectChipIcon,
                  {
                    backgroundColor: active
                      ? "rgba(255, 255, 255, 0.16)"
                      : tone.bg,
                  },
                ]}
              >
                <Ionicons
                  name={subjectIconMap[option.icon]}
                  size={14}
                  color={active ? colors.white : tone.fg}
                />
              </View>
              <Text
                numberOfLines={1}
                style={[
                  styles.subjectChipText,
                  active
                    ? styles.subjectChipTextActive
                    : styles.subjectChipTextInactive,
                ]}
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

export function FilterChips({
  options,
  value,
  onChange,
}: {
  options: string[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.chipsRow}
    >
      {options.map((option) => {
        const active = option === value;
        return (
          <Pressable
            key={option}
            onPress={() => onChange(option)}
            style={[
              styles.chip,
              active ? styles.chipActive : styles.chipInactive,
            ]}
          >
            <Text
              style={[
                styles.chipText,
                active ? styles.chipTextActive : styles.chipTextInactive,
              ]}
            >
              {option}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function SearchField({
  value,
  onChangeText,
  placeholder,
  style,
}: {
  value?: string;
  onChangeText?: (text: string) => void;
  placeholder: string;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.searchField, style]}>
      <Ionicons name="search-outline" size={18} color={colors.muted} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.mutedLight}
        style={styles.searchInput}
      />
    </View>
  );
}

export function Field({
  label,
  helper,
  style,
  ...inputProps
}: TextInputProps & {
  label: string;
  helper?: string;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.field, style]}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        placeholderTextColor={colors.mutedLight}
        style={[
          styles.textInput,
          inputProps.multiline && styles.textArea,
        ]}
        {...inputProps}
      />
      {helper ? <Text style={styles.fieldHelper}>{helper}</Text> : null}
    </View>
  );
}

export function Toggle({
  value,
  onChange,
  label,
  description,
  icon,
}: {
  value: boolean;
  onChange: (value: boolean) => void;
  label?: string;
  description?: string;
  icon?: IconName;
}) {
  const control = (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)}
      style={[
        styles.toggleTrack,
        value ? styles.toggleTrackOn : styles.toggleTrackOff,
      ]}
    >
      <View
        style={[
          styles.toggleKnob,
          value ? styles.toggleKnobOn : styles.toggleKnobOff,
        ]}
      />
    </Pressable>
  );

  if (!label) return control;

  return (
    <Pressable
      onPress={() => onChange(!value)}
      style={styles.toggleRowCard}
    >
      {icon ? (
        <Ionicons name={icon} size={19} color={colors.muted} />
      ) : null}
      <View style={styles.toggleCopy}>
        <Text style={styles.toggleLabel}>{label}</Text>
        {description ? (
          <Text style={styles.toggleDescription}>{description}</Text>
        ) : null}
      </View>
      {control}
    </Pressable>
  );
}

export function Notice({
  text,
  tone = "success",
}: {
  text: string;
  tone?: "success" | "neutral";
}) {
  return (
    <View
      style={[
        styles.notice,
        tone === "success" ? styles.noticeSuccess : styles.noticeNeutral,
      ]}
    >
      <Ionicons
        name={tone === "success" ? "checkmark-circle" : "information-circle"}
        size={18}
        color={tone === "success" ? colors.success : colors.muted}
      />
      <Text
        style={[
          styles.noticeText,
          tone === "success" && { color: colors.success },
        ]}
      >
        {text}
      </Text>
    </View>
  );
}

export function EmptyState({
  icon,
  title,
  message,
}: {
  icon: IconName;
  title: string;
  message: string;
}) {
  return (
    <Card style={styles.emptyState}>
      <View style={styles.emptyIcon}>
        <Ionicons name={icon} size={22} color={colors.muted} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyMessage}>{message}</Text>
    </Card>
  );
}

export function roleLabel(role: AccountRole) {
  return roleLabels[role];
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.paper,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: 132,
    gap: spacing.md,
  },
  brandHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    paddingBottom: spacing.sm,
  },
  brandLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  brandMark: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.ink,
    alignItems: "center",
    justifyContent: "center",
  },
  brandMarkText: {
    color: colors.white,
    fontSize: 18,
    fontWeight: "800",
    letterSpacing: -0.8,
  },
  headerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.ink,
    alignItems: "center",
    justifyContent: "center",
  },
  headerAvatarText: {
    color: colors.white,
    fontWeight: "700",
    fontSize: 13,
  },
  bellButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  bellDot: {
    position: "absolute",
    top: 9,
    right: 10,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.rose,
    borderWidth: 1.5,
    borderColor: colors.surface,
  },
  roundButton: {
    alignItems: "center",
    justifyContent: "center",
  },
  roundButtonOutline: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.paper,
  },
  roundButtonSurface: {
    backgroundColor: colors.surface,
  },
  roundButtonDark: {
    backgroundColor: colors.ink,
  },
  detailHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
    paddingTop: spacing.xxs,
  },
  detailCopy: {
    flex: 1,
    gap: 2,
  },
  eyebrow: {
    ...typography.tiny,
    textTransform: "uppercase",
  },
  detailTitle: {
    fontSize: 27,
    lineHeight: 31,
    fontWeight: "700",
    letterSpacing: -0.75,
    color: colors.text,
  },
  detailSubtitle: {
    ...typography.muted,
    marginTop: 2,
  },
  detailRight: {
    alignItems: "flex-end",
    paddingTop: 4,
  },
  pageTitle: {
    gap: 3,
  },
  pageTitleText: {
    ...typography.hero,
  },
  pageSubtitle: {
    ...typography.muted,
    fontSize: 14,
  },
  sectionHeading: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: spacing.xs,
    marginTop: spacing.xxs,
  },
  sectionTitle: {
    ...typography.section,
    flex: 1,
  },
  sectionMeta: {
    ...typography.small,
  },
  sectionAction: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.text,
  },
  card: {
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  cardSurface: {
    backgroundColor: colors.surface,
  },
  cardPaper: {
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardPressed: {
    opacity: 0.82,
    transform: [{ scale: 0.995 }],
  },
  pressed: {
    opacity: 0.68,
  },
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    borderRadius: 14,
  },
  buttonSm: {
    paddingHorizontal: 13,
    paddingVertical: 8,
  },
  buttonMd: {
    paddingHorizontal: 16,
    paddingVertical: 11,
  },
  buttonLg: {
    paddingHorizontal: 20,
    paddingVertical: 15,
  },
  buttonPrimary: {
    backgroundColor: colors.ink,
  },
  buttonSecondary: {
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.border,
  },
  buttonGhost: {
    backgroundColor: colors.surface,
  },
  buttonDangerSoft: {
    backgroundColor: colors.dangerSoft,
  },
  buttonDisabled: {
    opacity: 0.45,
  },
  buttonText: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.text,
  },
  buttonTextSm: {
    fontSize: 13,
  },
  buttonTextPrimary: {
    color: colors.white,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    alignSelf: "flex-start",
  },
  badgeText: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: "700",
  },
  avatar: {
    alignItems: "center",
    justifyContent: "center",
  },
  avatarLight: {
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.border,
  },
  avatarDark: {
    backgroundColor: colors.ink,
  },
  avatarText: {
    color: colors.text,
    fontWeight: "700",
  },
  subjectIconTile: {
    alignItems: "center",
    justifyContent: "center",
  },
  subjectSelector: {
    gap: spacing.xs,
  },
  subjectSelectorLabel: {
    ...typography.tiny,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  subjectSelectorRow: {
    gap: spacing.xs,
    paddingRight: spacing.lg,
  },
  subjectChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingLeft: 6,
    paddingRight: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  subjectChipActive: {
    backgroundColor: colors.ink,
  },
  subjectChipInactive: {
    backgroundColor: colors.surface,
  },
  subjectChipIcon: {
    width: 26,
    height: 26,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  subjectChipText: {
    fontSize: 12.5,
    fontWeight: "700",
  },
  subjectChipTextActive: {
    color: colors.white,
  },
  subjectChipTextInactive: {
    color: colors.text,
  },
  chipsRow: {
    gap: spacing.xs,
    paddingRight: spacing.lg,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
  },
  chipActive: {
    backgroundColor: colors.ink,
  },
  chipInactive: {
    backgroundColor: colors.surface,
  },
  chipText: {
    fontSize: 13,
    fontWeight: "700",
  },
  chipTextActive: {
    color: colors.white,
  },
  chipTextInactive: {
    color: colors.muted,
  },
  searchField: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    height: 46,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: "500",
    color: colors.text,
    paddingVertical: 0,
  },
  field: {
    gap: 6,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.text,
  },
  fieldHelper: {
    ...typography.small,
  },
  textInput: {
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 13,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontSize: 14,
    fontWeight: "500",
    color: colors.text,
  },
  textArea: {
    minHeight: 94,
    textAlignVertical: "top",
  },
  toggleTrack: {
    width: 48,
    height: 28,
    borderRadius: 14,
    padding: 3,
    justifyContent: "center",
  },
  toggleTrackOn: {
    backgroundColor: colors.ink,
  },
  toggleTrackOff: {
    backgroundColor: colors.borderStrong,
  },
  toggleKnob: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.white,
  },
  toggleKnobOn: {
    alignSelf: "flex-end",
  },
  toggleKnobOff: {
    alignSelf: "flex-start",
  },
  toggleRowCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.paper,
    borderRadius: radius.md,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  toggleCopy: {
    flex: 1,
    gap: 1,
  },
  toggleLabel: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.text,
  },
  toggleDescription: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "500",
    color: colors.muted,
  },
  notice: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  noticeSuccess: {
    backgroundColor: colors.successSoft,
  },
  noticeNeutral: {
    backgroundColor: colors.surface,
  },
  noticeText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "600",
    color: colors.muted,
  },
  emptyState: {
    alignItems: "center",
    gap: spacing.xs,
    paddingVertical: spacing.xl,
  },
  emptyIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: {
    ...typography.cardTitle,
  },
  emptyMessage: {
    ...typography.muted,
    textAlign: "center",
    maxWidth: 250,
  },
});

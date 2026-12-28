import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { getDueCountdown, type DueCountdownStatus } from "@tuition/shared";
import { colors, radius, spacing } from "../theme";

const toneByStatus: Record<
  DueCountdownStatus,
  { background: string; foreground: string; border: string }
> = {
  upcoming: {
    background: colors.indigoSoft,
    foreground: colors.indigo,
    border: "#dfe2ff",
  },
  due: {
    background: colors.warningSoft,
    foreground: colors.warning,
    border: "#f4e3ba",
  },
  overdue: {
    background: colors.dangerSoft,
    foreground: colors.danger,
    border: "#f5d0d0",
  },
  unavailable: {
    background: colors.surface,
    foreground: colors.muted,
    border: colors.border,
  },
};

export function DueCountdown({ dueAt }: { dueAt: string }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1_000);
    return () => clearInterval(interval);
  }, []);

  const countdown = getDueCountdown(dueAt, now);
  const tone = toneByStatus[countdown.status];

  return (
    <View
      style={[
        styles.countdown,
        { backgroundColor: tone.background, borderColor: tone.border },
      ]}
      accessibilityLabel={`Assignment deadline: ${countdown.label}`}
    >
      <Ionicons name="time-outline" size={19} color={tone.foreground} />
      <View style={styles.copy}>
        <Text style={[styles.caption, { color: tone.foreground }]}>
          Live deadline clock
        </Text>
        <Text style={[styles.time, { color: tone.foreground }]}>
          {countdown.label}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  countdown: {
    alignSelf: "flex-start",
    maxWidth: "100%",
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.md,
  },
  copy: {
    flexShrink: 1,
    gap: 2,
  },
  caption: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.8,
    textTransform: "uppercase",
    opacity: 0.78,
  },
  time: {
    fontSize: 14,
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
  },
});

import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { colors, spacing } from "../theme";

export function UnderlineTabs({
  tabs,
  value,
  onChange,
}: {
  tabs: string[];
  value: string;
  onChange: (tab: string) => void;
}) {
  return (
    <View style={styles.wrap}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {tabs.map((tab) => {
          const active = tab === value;
          return (
            <Pressable
              key={tab}
              onPress={() => onChange(tab)}
              style={styles.tab}
            >
              <Text style={[styles.label, active && styles.labelActive]}>
                {tab}
              </Text>
              <View
                style={[styles.indicator, active && styles.indicatorActive]}
              />
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  row: {
    flexDirection: "row",
    gap: spacing.lg,
  },
  tab: {
    paddingBottom: 8,
    paddingTop: 4,
    gap: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.muted,
  },
  labelActive: {
    color: colors.text,
    fontWeight: "700",
  },
  indicator: {
    height: 2,
    borderRadius: 2,
    backgroundColor: "transparent",
  },
  indicatorActive: {
    backgroundColor: colors.ink,
  },
});

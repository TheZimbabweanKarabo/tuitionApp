import Ionicons from "@expo/vector-icons/Ionicons";
import { Tabs } from "expo-router";
import { StyleSheet, View } from "react-native";
import type { IconName } from "../../../components/RoleSwitcher";
import { WorkspaceGate } from "../../../components/WorkspaceGate";
import { colors } from "../../../theme";

export const unstable_settings = {
  anchor: "home",
};

function TabIcon({
  name,
  focused,
}: {
  name: IconName;
  focused: boolean;
}) {
  return (
    <View style={[styles.iconWrap, focused && styles.iconWrapActive]}>
      <Ionicons
        name={name}
        size={20}
        color={focused ? colors.white : "#8E8E93"}
      />
    </View>
  );
}

export default function TeacherTabsLayout() {
  return (
    <WorkspaceGate role="teacher">
      <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        sceneStyle: { backgroundColor: colors.paper },
        tabBarStyle: styles.tabBar,
        tabBarItemStyle: styles.tabItem,
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: "Home",
          tabBarIcon: ({ focused }) => (
            <TabIcon
              name={focused ? "home" : "home-outline"}
              focused={focused}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="subjects"
        options={{
          title: "Subjects",
          tabBarIcon: ({ focused }) => (
            <TabIcon
              name={focused ? "school" : "school-outline"}
              focused={focused}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="grading"
        options={{
          title: "Grading",
          tabBarIcon: ({ focused }) => (
            <TabIcon
              name={focused ? "list" : "list-outline"}
              focused={focused}
            />
          ),
        }}
      />
      <Tabs.Screen name="subject/[id]" options={{ href: null }} />
      <Tabs.Screen
        name="upload/[subjectId]/[mode]"
        options={{ href: null }}
      />
      <Tabs.Screen
        name="grade-select/[subjectId]"
        options={{ href: null }}
      />
      <Tabs.Screen
        name="grade-entry/[subjectId]/[assessmentId]"
        options={{ href: null }}
      />
      <Tabs.Screen
        name="submissions/[subjectId]/[assignmentId]"
        options={{ href: null }}
      />
      <Tabs.Screen
        name="submission/[subjectId]/[assignmentId]/[studentId]"
        options={{ href: null }}
      />
      <Tabs.Screen name="settings/[id]" options={{ href: null }} />
      </Tabs>
    </WorkspaceGate>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    position: "absolute",
    left: 20,
    right: 20,
    bottom: 14,
    height: 66,
    backgroundColor: colors.ink,
    borderRadius: 33,
    borderTopWidth: 0,
    paddingHorizontal: 16,
    paddingTop: 9,
    paddingBottom: 9,
    shadowColor: "#0B0B0C",
    shadowOpacity: 0.18,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
  },
  tabItem: {
    height: 48,
  },
  iconWrap: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  iconWrapActive: {
    backgroundColor: "#2C2C2E",
  },
});

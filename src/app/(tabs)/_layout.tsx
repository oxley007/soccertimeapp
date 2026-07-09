import { Tabs } from "expo-router";
import { StyleSheet, Text } from "react-native";

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarActiveTintColor: "#F8FAFC",
        tabBarInactiveTintColor: "#94A3B8",
        tabBarLabelStyle: styles.tabBarLabel,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "📋 Setup Roster",
          // Bypasses icon library dependencies using clean text markers
          tabBarIcon: ({ focused }) => (
            <Text style={[styles.iconText, focused && styles.iconActive]}>
              📋
            </Text>
          ),
        }}
      />
      <Tabs.Screen
        name="live"
        options={{
          title: "⏱️ Live Center",
          tabBarIcon: ({ focused }) => (
            <Text style={[styles.iconText, focused && styles.iconActive]}>
              ⏱️
            </Text>
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: "#1E293B",
    borderTopWidth: 1,
    borderColor: "#334155",
    height: 60,
    paddingBottom: 6,
    paddingTop: 6,
  },
  tabBarLabel: {
    fontSize: 11,
    fontWeight: "700",
  },
  iconText: {
    fontSize: 18,
    opacity: 0.6,
  },
  iconActive: {
    opacity: 1,
  },
});

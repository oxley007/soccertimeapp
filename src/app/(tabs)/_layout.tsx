import { Tabs } from "expo-router";
import NextSubTabBar from "../../components/navigation/NextSubTabBar";

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
      }}
      // 🟢 Custom navigation controller component override hook
      tabBar={() => <NextSubTabBar />}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Setup Roster",
        }}
      />
      <Tabs.Screen
        name="live"
        options={{
          title: "Live Center",
        }}
      />
    </Tabs>
  );
}

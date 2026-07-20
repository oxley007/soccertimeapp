import { Tabs } from "expo-router";
import NextSubTabBar from "../../components/navigation/NextSubTabBar";

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
      }}
      tabBar={() => <NextSubTabBar />}
    >
      <Tabs.Screen name="index" options={{ title: "Setup Roster" }} />
      <Tabs.Screen name="live" options={{ title: "Live Center" }} />
      <Tabs.Screen name="settings" options={{ title: "Match Settings" }} />
    </Tabs>
  );
}

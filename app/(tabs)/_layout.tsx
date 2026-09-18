// @ts-nocheck
import { Ionicons } from "../../lib/icons";
import { Tabs } from "expo-router";

const tabs = [
  ["index", "Home", "home-outline"],
  ["history", "History", "navigate-outline"],
  ["wallet", "Wallet", "wallet-outline"],
  ["account", "Account", "person-outline"],
] as const;

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        animation: "shift",
        headerShown: false,
        tabBarActiveTintColor: "#0d0795",
        tabBarInactiveTintColor: "#8d8d87",
        tabBarStyle: {
          height: 78,
          paddingTop: 8,
          paddingBottom: 10,
          borderTopColor: "#deded8",
        },
        tabBarLabelStyle: { fontSize: 13 },
      }}
    >
      {tabs.map(([name, title, icon]) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            tabBarIcon: ({ color, size }) => (
              <Ionicons name={icon} color={color} size={size} />
            ),
          }}
        />
      ))}
      <Tabs.Screen name="requests" options={{ href: null }} />
    </Tabs>
  );
}

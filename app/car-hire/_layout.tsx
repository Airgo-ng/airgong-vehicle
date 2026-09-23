// @ts-nocheck
import { Ionicons } from "../../lib/icons";
import { Redirect, Tabs } from "expo-router";
import { useAuth } from "../../context/auth-context";

const hirerTabs = [
  ["index", "Dashboard", "grid-outline"],
  ["requests", "Requests", "chatbubble-outline"],
  ["earnings", "Earnings", "wallet-outline"],
  ["account", "Account", "person-outline"],
] as const;

export default function CarHireLayout() {
  const { status, user } = useAuth();
  if (status === "loading") return null;
  if (status !== "authenticated" || user?.role !== "partner") {
    return <Redirect href="/auth" />;
  }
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
      {hirerTabs.map(([name, title, icon]) => (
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
    </Tabs>
  );
}

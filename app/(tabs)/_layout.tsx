// @ts-nocheck
import { Ionicons } from "../../lib/icons";
import { Redirect, Tabs } from "expo-router";
import { useAuth } from "../../context/auth-context";

const tabs = [
  ["index", "Home", "home-outline"],
  ["history", "History", "navigate-outline"],
  ["wallet", "Wallet", "wallet-outline"],
  ["account", "Account", "person-outline"],
] as const;

export default function TabsLayout() {
  const { status, user } = useAuth();
  if (status === "loading") return null;
  if (status !== "authenticated" || user?.role !== "driver")
    return <Redirect href="/auth" />;
  if (!user.isApproved) return <Redirect href="/auth/review" />;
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
      <Tabs.Screen name="active-trip" options={{ href: null }} />
    </Tabs>
  );
}

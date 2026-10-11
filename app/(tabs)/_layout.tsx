// @ts-nocheck
import { Ionicons } from "../../lib/icons";
import { Redirect, Tabs } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "../../context/auth-context";
import { useHireDriver } from "../../lib/use-hire-driver";

const tabs = [
  ["index", "Home", "home-outline"],
  ["history", "History", "navigate-outline"],
  ["wallet", "Wallet", "wallet-outline"],
  ["account", "Account", "person-outline"],
] as const;

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const { status, user } = useAuth();
  const { hireDriver, loading } = useHireDriver();
  if (status === "loading") return null;
  if (status !== "authenticated" || user?.role !== "driver")
    return <Redirect href="/auth" />;
  if (!user.isApproved) return <Redirect href="/auth/review" />;
  if (loading) return null;
  // Car hire is paid through escrow, so its drivers have no wallet or ride history tabs.
  const hidden = hireDriver ? new Set(["history", "wallet"]) : new Set<string>();
  return (
    <Tabs
      screenOptions={{
        animation: "shift",
        headerShown: false,
        tabBarActiveTintColor: "#0d0795",
        tabBarInactiveTintColor: "#8d8d87",
        tabBarStyle: {
          // Sit above the phone's back/home buttons on every device.
          height: 68 + insets.bottom,
          paddingTop: 8,
          paddingBottom: Math.max(10, insets.bottom),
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
            title: hireDriver && name === "index" ? "Hires" : title,
            href: hidden.has(name) ? null : undefined,
            tabBarIcon: ({ color, size }) => (
              <Ionicons name={hireDriver && name === "index" ? "calendar-outline" : icon} color={color} size={size} />
            ),
          }}
        />
      ))}
      <Tabs.Screen name="requests" options={{ href: null }} />
      <Tabs.Screen name="active-trip" options={{ href: null }} />
    </Tabs>
  );
}

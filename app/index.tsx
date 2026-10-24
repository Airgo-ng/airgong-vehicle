import { Redirect } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { dashboardFor, hasDraftContent, useAuth } from "../context/auth-context";
import { hasSeenWelcome, markWelcomeSeen } from "../lib/welcome-seen";

export default function Index() {
  const { draftReady, status, user, registration } = useAuth();
  // The welcome slides show once, the first time the app opens (never to someone already signed in,
  // or someone part-way through signing up).
  const [seenWelcome, setSeenWelcome] = useState<boolean | null>(null);
  useEffect(() => {
    let active = true;
    void hasSeenWelcome().then((seen) => { if (active) setSeenWelcome(seen); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (seenWelcome === false && (user || hasDraftContent(registration))) {
      void markWelcomeSeen();
      setSeenWelcome(true);
    }
  }, [registration, seenWelcome, user]);

  if (status === "loading" || seenWelcome === null || !draftReady) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator color="#080891" />
      </View>
    );
  }

  if (user) return <Redirect href={dashboardFor(user)} />;
  return <Redirect href={seenWelcome || hasDraftContent(registration) ? "/auth" : "/auth/welcome"} />;
}

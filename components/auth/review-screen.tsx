import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../../context/auth-context";
import { Ionicons } from "../../lib/icons";
import { EmailVerificationCard } from "./email-verification-card";

export default function ReviewScreen() {
  const router = useRouter();
  const { logout, user, registration } = useAuth();
  const { verify } = useLocalSearchParams<{ verify?: string }>();
  // A new account has to confirm its email before it can sign in (shown right after submitting).
  const email = registration.email.trim().toLowerCase();
  const askToVerify = !user && verify === "1" && Boolean(email);
  const [emailConfirmed, setEmailConfirmed] = useState(false);
  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.page}>
        <View style={styles.icon}>
          <Ionicons name="refresh" size={48} color="#c98900" />
        </View>
        <Text style={styles.title}>We are reviewing your details</Text>
        <Text style={styles.subtitle}>
          {askToVerify
            ? "Your vehicle profile and documents have been submitted. Confirm your email now, then sign in later to check whether your access has been approved."
            : "Your vehicle profile and documents have been submitted. Sign in later to check whether your access has been approved."}
        </Text>
        {askToVerify ? <EmailVerificationCard email={email} onVerified={() => setEmailConfirmed(true)} /> : null}
        <View style={styles.statusCard}>
          <Status color="#1d9160" label="Details received" />
          <View style={styles.divider} />
          {askToVerify ? (
            <>
              <Status
                color={emailConfirmed ? "#1d9160" : "#d08c00"}
                label="Email confirmed"
                detail={emailConfirmed ? undefined : "Check your inbox"}
              />
              <View style={styles.divider} />
            </>
          ) : null}
          <Status
            color="#d08c00"
            label="Documents checked"
            detail="In progress"
          />
          <View style={styles.divider} />
          <Status color="#ededeb" label="Account activated" muted />
        </View>
        <View style={styles.notice}>
          <Ionicons name="alert-outline" size={34} color="#c98900" />
          <Text style={styles.noticeText}>
            You cannot accept trips or publish vehicles until Airgo approves your documents.
          </Text>
        </View>
        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            style={styles.primary}
            onPress={async () => {
              if (user) await logout();
              router.replace("/auth/login");
            }}
          >
            <Text style={styles.primaryText}>
              {user ? "Sign out" : "Go to sign in"}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
function Status({
  color,
  label,
  detail,
  muted,
}: {
  color: string;
  label: string;
  detail?: string;
  muted?: boolean;
}) {
  return (
    <View style={styles.status}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={[styles.statusLabel, muted && styles.muted]}>{label}</Text>
      {detail && <Text style={styles.detail}>{detail}</Text>}
    </View>
  );
}
const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#f8f9fb" },
  page: { flexGrow: 1, paddingHorizontal: 32, paddingTop: 40, paddingBottom: 56 },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#fff5df",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    marginBottom: 20,
  },
  title: {
    color: "#1f1f1f",
    fontSize: 30,
    lineHeight: 38,
    fontWeight: "600",
    letterSpacing: -0.1,
  },
  subtitle: { color: "#72726e", fontSize: 16, lineHeight: 25, marginTop: 10 },
  statusCard: {
    backgroundColor: "#fff",
    borderRadius: 24,
    paddingHorizontal: 24,
    paddingVertical: 28,
    marginTop: 30,
  },
  status: {
    minHeight: 30,
    flexDirection: "row",
    alignItems: "center",
    gap: 20,
  },
  dot: { width: 20, height: 20, borderRadius: 20 },
  statusLabel: { flex: 1, color: "#242424", fontSize: 16 },
  muted: { color: "#999995" },
  detail: { color: "#c98900", fontSize: 13 },
  divider: { height: 2, backgroundColor: "#deded9", marginVertical: 16 },
  notice: {
    backgroundColor: "#fff6e2",
    borderRadius: 24,
    padding: 15,
    marginTop: 28,
    flexDirection: "row",
    gap: 10,
  },
  noticeText: { flex: 1, color: "#716e67", fontSize: 11, lineHeight: 15 },
  actions: { marginTop: "auto", gap: 18 },
  primary: {
    minHeight: 50,
    borderRadius: 17,
    backgroundColor: "#ffb619",
    alignItems: "center",
    justifyContent: "center",
  },
  primaryText: { fontSize: 16, color: "#171717", fontWeight: "500" },
  secondary: {
    minHeight: 50,
    borderRadius: 17,
    borderWidth: 2,
    borderColor: "#deded9",
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryText: { fontSize: 16, color: "#202020", fontWeight: "500" },
});

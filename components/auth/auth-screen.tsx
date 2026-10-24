import { useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "../../lib/icons";
import { hasDraftContent, useAuth, type RegistrationDraft } from "../../context/auth-context";

const benefits = [
  {
    icon: "shield-checkmark-outline",
    title: "You always get paid",
    description:
      "Airgo holds every payment in escrow and releases it when the job is done.",
  },
  {
    icon: "wallet-outline",
    title: "One balance",
    description: "Money from stays, rides and hire arrives in a single payout.",
  },
  {
    icon: "user-outline",
    title: "You stay in control",
    description: "Set your own prices and accept only the jobs you want.",
  },
];

/** Where to pick up an unfinished sign-up: the first step that still needs something. */
function resumeRoute(draft: RegistrationDraft) {
  const accountDone = Boolean(draft.name.trim() && draft.phone.trim() && draft.city.trim() && draft.email.trim()
    && draft.password.length >= 8 && draft.password === draft.confirmation);
  if (!accountDone) return "/auth/signup" as const;
  if (draft.business === "car-hire") return { pathname: "/auth/verify-vehicles" as const, params: { role: "car-hire" } };
  const started = Boolean(draft.photo || draft.vehiclePhoto || Object.keys(draft.documents).length || draft.vehicle.make.trim());
  return started ? ("/auth/verify-driving" as const) : ("/auth/role" as const);
}

export function AuthScreen() {
  const router = useRouter();
  const { hasSavedDraft, registration, resetRegistration } = useAuth();
  // Android sometimes closes the app while a file or photo is being chosen; the sign-up is kept.
  const canResume = hasSavedDraft && hasDraftContent(registration);
  const savedDocuments = Object.keys(registration.documents).length + (registration.photo ? 1 : 0) + (registration.vehiclePhoto ? 1 : 0);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.page} bounces={false}>
        <View style={styles.hero}>
          <Text style={styles.logo}>
            Airgo<Text style={styles.logoAccent}>.ng</Text>
          </Text>
          <Text style={styles.title}>Earn with Airgo</Text>
          <Text style={styles.subtitle}>
            List a property, drive, or hire out your vehicles.{"\n"}One app, one
            payout.
          </Text>
        </View>
        <View style={styles.content}>
          <View style={styles.benefits}>
            {benefits.map((benefit) => (
              <View key={benefit.title} style={styles.benefit}>
                <View style={styles.iconBox}>
                  <Ionicons name={benefit.icon} size={19} color="#05058b" />
                </View>
                <View style={styles.copy}>
                  <Text style={styles.benefitTitle}>{benefit.title}</Text>
                  <Text style={styles.description}>{benefit.description}</Text>
                </View>
              </View>
            ))}
          </View>
          {canResume ? (
            <View style={styles.resume}>
              <Text style={styles.resumeTitle}>Finish your sign-up</Text>
              <Text style={styles.resumeText}>
                {registration.name.trim() ? `${registration.name.trim().split(/\s+/)[0]}, your` : "Your"} details
                {savedDocuments ? ` and ${savedDocuments} upload${savedDocuments === 1 ? "" : "s"}` : ""} are saved on this phone. Carry on where you stopped.
              </Text>
              <Pressable accessibilityRole="button" style={styles.resumeButton} onPress={() => router.push(resumeRoute(registration))}>
                <Text style={styles.primaryText}>Continue sign-up</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={resetRegistration} hitSlop={8}>
                <Text style={styles.resumeAgain}>Start again</Text>
              </Pressable>
            </View>
          ) : null}
          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              style={styles.primaryButton}
              onPress={() => router.push("/auth/signup")}
            >
              <Text style={styles.primaryText}>Become a partner</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              style={styles.secondaryButton}
              onPress={() => router.push("/auth/login")}
            >
              <Text style={styles.secondaryText}>
                I already have an account
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#fff" },
  page: { flexGrow: 1, backgroundColor: "#fff" },
  hero: {
    backgroundColor: "#080891",
    paddingHorizontal: 32,
    paddingTop: 45,
    paddingBottom: 33,
  },
  logo: { color: "#fff", fontSize: 19, fontWeight: "800", letterSpacing: -1.5 },
  logoAccent: { color: "#ffb619" },
  title: {
    color: "#fff",
    fontSize: 47,
    lineHeight: 74,
    fontWeight: "500",
    letterSpacing: -2.5,
    marginTop: 3,
  },
  subtitle: {
    color: "#e7e7ff",
    fontSize: 13,
    lineHeight: 18,
    marginTop: 5,
    // letterSpacing: ,
  },
  content: {
    flex: 1,
    paddingHorizontal: 32,
    paddingTop: 30,
    paddingBottom: 24,
  },
  benefits: { gap: 40 },
  benefit: { flexDirection: "row", alignItems: "flex-start", gap: 27 },
  iconBox: {
    width: 50,
    height: 50,
    borderRadius: 15,
    backgroundColor: "#e8e8f6",
    alignItems: "center",
    justifyContent: "center",
  },
  copy: { flex: 1, paddingTop: 0 },
  benefitTitle: {
    color: "#202020",
    fontSize: 18,
    lineHeight: 0,
    fontWeight: "500",
    letterSpacing: -0.5,
  },
  description: {
    color: "#71716d",
    fontSize: 15,
    lineHeight: 18,
    marginTop: 10,
  },
  actions: { marginTop: 50, gap: 20 },
  resume: { marginTop: 32, padding: 20, borderRadius: 20, borderWidth: 2, borderColor: "#f2d9a3", backgroundColor: "#fffaf0", gap: 10 },
  resumeTitle: { color: "#1f1f1f", fontSize: 18, fontWeight: "600" },
  resumeText: { color: "#5f5f5b", fontSize: 14, lineHeight: 20 },
  resumeButton: { minHeight: 56, borderRadius: 16, backgroundColor: "#ffb619", alignItems: "center", justifyContent: "center", marginTop: 4 },
  resumeAgain: { color: "#080891", fontSize: 15, fontWeight: "600", textAlign: "center" },
  primaryButton: {
    minHeight: 70,
    borderRadius: 17,
    backgroundColor: "#ffb619",
    alignItems: "center",
    justifyContent: "center",
  },
  primaryText: { color: "#171717", fontSize: 20, fontWeight: "500" },
  secondaryButton: {
    minHeight: 70,
    borderRadius: 17,
    borderWidth: 2,
    borderColor: "#deded9",
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryText: { color: "#242424", fontSize: 20, fontWeight: "500" },
});

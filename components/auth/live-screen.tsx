import { useLocalSearchParams, useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "../../lib/icons";

export default function LiveScreen() {
  const router = useRouter();
  const { role } = useLocalSearchParams<{ role?: string }>();
  const dashboardRoute = role === "car-hire" ? "/car-hire" : "/(tabs)";
  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.page}>
        <View style={styles.content}>
          <View style={styles.icon}>
            <Ionicons name="checkmark" size={20} color="#178f5d" />
          </View>
          <Text style={styles.title}>You are live on Airgo</Text>
          <Text style={styles.subtitle}>
            Your hotel is listed and you can start accepting ride requests. Add
            your first rooms to start receiving bookings.
          </Text>
        </View>
        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            style={styles.primary}
            onPress={() =>
              router.push({
                pathname: "/auth/fund-wallet",
                params: { role: role ?? "driving" },
              })
            }
          >
            <Text style={styles.primaryText}>Set up my listings</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.replace(dashboardRoute)}
          >
            <Text style={styles.secondaryText}>Go to dashboard</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#f8f9fb" },
  page: { flex: 1, paddingHorizontal: 24, paddingTop: 96, paddingBottom: 32 },
  content: { alignItems: "center" },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#e7f5ee",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 38,
    borderWidth: 3,
    borderColor: "#178f5d",
  },
  title: {
    color: "#1c1c1c",
    fontSize: 38,
    lineHeight: 46,
    fontWeight: "600",
    letterSpacing: -1.6,
    textAlign: "center",
  },
  subtitle: {
    color: "#70706c",
    fontSize: 18,
    lineHeight: 22,
    marginTop: 10,
    textAlign: "center",
  },
  actions: { marginTop: "auto", alignItems: "center", gap: 48 },
  primary: {
    width: "100%",
    minHeight: 70,
    borderRadius: 17,
    backgroundColor: "#ffb619",
    alignItems: "center",
    justifyContent: "center",
  },
  primaryText: { color: "#111", fontSize: 20, fontWeight: "500" },
  secondaryText: { color: "#080891", fontSize: 20, fontWeight: "500" },
});

export function FundWalletScreen() {
  const router = useRouter();
  const { role } = useLocalSearchParams<{ role?: string }>();
  const dashboardRoute = role === "car-hire" ? "/car-hire" : "/(tabs)";
  return (
    <SafeAreaView style={walletStyles.safeArea}>
      <View style={walletStyles.page}>
        <Pressable
          accessibilityLabel="Go back"
          accessibilityRole="button"
          onPress={() =>
            router.canGoBack() ? router.back() : router.replace("/auth/live")
          }
          style={walletStyles.back}
        >
          <Ionicons name="arrow-back" size={34} color="#202020" />
        </Pressable>
        <View style={walletStyles.progress}>
          {[0, 1, 2, 3].map((step) => (
            <View key={step} style={walletStyles.progressItem} />
          ))}
        </View>
        <Text style={walletStyles.title}>Fund your wallet</Text>
        <Text style={walletStyles.subtitle}>
          Airgo takes its 11% from here, so you need a balance before you can
          accept jobs.
        </Text>
        <View style={walletStyles.info}>
          <Text style={walletStyles.infoText}>
            • Keep at least ₦1,000 to stay active\n\n• 11% is taken each time
            you accept a job\n\n• Passengers pay your fare directly, in cash or
            transfer\n\n• Cancelled jobs are refunded to your wallet
          </Text>
        </View>
        <Text style={walletStyles.label}>How much to start with?</Text>
        <View style={walletStyles.amount}>
          <Text style={walletStyles.amountText}>₦5,000</Text>
        </View>
        <View style={walletStyles.choices}>
          {["₦1,000", "₦5,000", "₦10,000"].map((amount, index) => (
            <View
              key={amount}
              style={[
                walletStyles.choice,
                index === 1 && walletStyles.selected,
              ]}
            >
              <Text
                style={[
                  walletStyles.choiceText,
                  index === 1 && walletStyles.selectedText,
                ]}
              >
                {amount}
              </Text>
            </View>
          ))}
        </View>
        <View style={walletStyles.actions}>
          <Pressable
            accessibilityRole="button"
            style={walletStyles.primary}
            onPress={() => router.replace(dashboardRoute)}
          >
            <Text style={walletStyles.primaryText}>Fund wallet and start</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.replace(dashboardRoute)}
          >
            <Text style={walletStyles.secondaryText}>I will do this later</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}
const walletStyles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#fff" },
  page: { flex: 1, paddingHorizontal: 32, paddingTop: 32, paddingBottom: 66 },
  back: { width: 40, height: 42, justifyContent: "center", marginBottom: 22 },
  progress: { flexDirection: "row", gap: 12, marginBottom: 20 },
  progressItem: {
    flex: 1,
    height: 8,
    borderRadius: 5,
    backgroundColor: "#080891",
  },
  title: { color: "#1f1f1f", fontSize: 30, lineHeight: 38, fontWeight: "600" },
  subtitle: { color: "#72726e", fontSize: 16, lineHeight: 25, marginTop: 10 },
  info: {
    backgroundColor: "#e7e8f3",
    borderRadius: 24,
    padding: 24,
    marginTop: 48,
  },
  infoText: { color: "#70706c", fontSize: 17, lineHeight: 25 },
  label: { color: "#70706c", fontSize: 17, marginTop: 48 },
  amount: {
    height: 100,
    borderWidth: 3,
    borderColor: "#080891",
    borderRadius: 18,
    justifyContent: "center",
    paddingHorizontal: 20,
    marginTop: 22,
  },
  amountText: { color: "#1f1f1f", fontSize: 30, fontWeight: "600" },
  choices: { flexDirection: "row", gap: 16, marginTop: 20 },
  choice: {
    flex: 1,
    height: 40,
    borderWidth: 2,
    borderColor: "#deded9",
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  selected: { backgroundColor: "#e7e8f3", borderColor: "#080891" },
  choiceText: { fontSize: 15, color: "#222" },
  selectedText: { color: "#080891" },
  actions: { marginTop: "auto", alignItems: "center", gap: 25 },
  primary: {
    width: "100%",
    minHeight: 70,
    borderRadius: 17,
    backgroundColor: "#ffb619",
    alignItems: "center",
    justifyContent: "center",
  },
  primaryText: { color: "#111", fontSize: 20 },
  secondaryText: { color: "#080891", fontSize: 20 },
});

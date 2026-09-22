import { useRouter } from "expo-router";
import { Pressable, SafeAreaView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "../../lib/icons";

export default function LiveScreen() {
  const router = useRouter();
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
            onPress={() => router.push("/auth/fund-wallet")}
          >
            <Text style={styles.primaryText}>Set up my listings</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.replace("/(tabs)")}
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
  page: { flex: 1, paddingHorizontal: 32, paddingTop: 40, paddingBottom: 66 },
  content: { alignItems: "center" },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#e7f5ee",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
    borderWidth: 3,
    borderColor: "#178f5d",
  },
  title: {
    color: "#1c1c1c",
    fontSize: 30,
    lineHeight: 38,
    fontWeight: "600",
    letterSpacing: -1.6,
    textAlign: "center",
  },
  subtitle: {
    color: "#70706c",
    fontSize: 17,
    lineHeight: 25,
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
  secondaryText: { color: "#080891", fontSize: 16, fontWeight: "500" },
});

export function FundWalletScreen() {
  const router = useRouter();
  return (
    <SafeAreaView style={walletStyles.safeArea}>
      <View style={walletStyles.page}>
        <Pressable
          accessibilityLabel="Go back"
          accessibilityRole="button"
          onPress={() => router.back()}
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
            onPress={() => router.replace("/(tabs)")}
          >
            <Text style={walletStyles.primaryText}>Fund wallet and start</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.replace("/(tabs)")}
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
  progress: { flexDirection: "row", gap: 12, marginBottom: 56 },
  progressItem: {
    flex: 1,
    height: 8,
    borderRadius: 5,
    backgroundColor: "#080891",
  },
  title: { color: "#1f1f1f", fontSize: 56, lineHeight: 65, fontWeight: "600" },
  subtitle: { color: "#72726e", fontSize: 30, lineHeight: 42, marginTop: 20 },
  info: {
    backgroundColor: "#e7e8f3",
    borderRadius: 24,
    padding: 24,
    marginTop: 48,
  },
  infoText: { color: "#70706c", fontSize: 26, lineHeight: 36 },
  label: { color: "#70706c", fontSize: 27, marginTop: 48 },
  amount: {
    height: 145,
    borderWidth: 3,
    borderColor: "#080891",
    borderRadius: 18,
    justifyContent: "center",
    paddingHorizontal: 30,
    marginTop: 22,
  },
  amountText: { color: "#1f1f1f", fontSize: 58, fontWeight: "600" },
  choices: { flexDirection: "row", gap: 16, marginTop: 20 },
  choice: {
    flex: 1,
    height: 68,
    borderWidth: 2,
    borderColor: "#deded9",
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  selected: { backgroundColor: "#e7e8f3", borderColor: "#080891" },
  choiceText: { fontSize: 25, color: "#222" },
  selectedText: { color: "#080891" },
  actions: { marginTop: "auto", alignItems: "center", gap: 48 },
  primary: {
    width: "100%",
    minHeight: 104,
    borderRadius: 17,
    backgroundColor: "#ffb619",
    alignItems: "center",
    justifyContent: "center",
  },
  primaryText: { color: "#111", fontSize: 31 },
  secondaryText: { color: "#080891", fontSize: 31 },
});

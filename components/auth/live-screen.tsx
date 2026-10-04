import { useLocalSearchParams, useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "../../lib/icons";

export default function LiveScreen() {
  const router = useRouter();
  const { role } = useLocalSearchParams<{ role?: string }>();
  const isCarHire = role === "car-hire";
  const dashboardRoute = isCarHire ? "/car-hire" : "/(tabs)";

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.page}>
        <View style={styles.content}>
          <View style={styles.icon}>
            <Ionicons name="checkmark" size={20} color="#178f5d" />
          </View>
          <Text style={styles.title}>You are live on Airgo</Text>
          <Text style={styles.subtitle}>
            {isCarHire
              ? "Add and manage your vehicles, respond to hire requests, and track booking earnings from your dashboard."
              : "Your driver account is ready. Fund your wallet to start: Airgo takes 11% from it each time you accept a job, and passengers pay you directly in cash or transfer."}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          style={styles.primary}
          onPress={() => {
            router.replace(dashboardRoute);
            if (!isCarHire) router.push("/wallet-top-up");
          }}
        >
          <Text style={styles.primaryText}>
            {isCarHire ? "Set up my cars" : "Fund wallet and start"}
          </Text>
        </Pressable>
        {!isCarHire ? (
          <Pressable accessibilityRole="button" style={styles.secondary} onPress={() => router.replace(dashboardRoute)}>
            <Text style={styles.secondaryText}>I will do this later</Text>
          </Pressable>
        ) : null}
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
    lineHeight: 26,
    marginTop: 12,
    textAlign: "center",
  },
  primary: {
    minHeight: 70,
    borderRadius: 17,
    backgroundColor: "#ffb619",
    alignItems: "center",
    justifyContent: "center",
    marginTop: "auto",
  },
  primaryText: { color: "#111", fontSize: 20, fontWeight: "500" },
  secondary: { alignItems: "center", paddingVertical: 18 },
  secondaryText: { color: "#0d0795", fontSize: 17, fontWeight: "500" },
});

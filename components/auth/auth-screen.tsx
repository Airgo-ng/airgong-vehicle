import { useRouter } from "expo-router";
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "../../lib/icons";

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

export function AuthScreen() {
  const router = useRouter();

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
                  <Ionicons name={benefit.icon} size={32} color="#05058b" />
                </View>
                <View style={styles.copy}>
                  <Text style={styles.benefitTitle}>{benefit.title}</Text>
                  <Text style={styles.description}>{benefit.description}</Text>
                </View>
              </View>
            ))}
          </View>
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
  logo: { color: "#fff", fontSize: 36, fontWeight: "800", letterSpacing: -1.5 },
  logoAccent: { color: "#ffb619" },
  title: {
    color: "#fff",
    fontSize: 68,
    lineHeight: 74,
    fontWeight: "500",
    letterSpacing: -2.5,
    marginTop: 13,
  },
  subtitle: {
    color: "#e7e7ff",
    fontSize: 30,
    lineHeight: 43,
    marginTop: 18,
    letterSpacing: -0.5,
  },
  content: {
    flex: 1,
    paddingHorizontal: 32,
    paddingTop: 56,
    paddingBottom: 24,
  },
  benefits: { gap: 40 },
  benefit: { flexDirection: "row", alignItems: "flex-start", gap: 27 },
  iconBox: {
    width: 84,
    height: 84,
    borderRadius: 22,
    backgroundColor: "#e8e8f6",
    alignItems: "center",
    justifyContent: "center",
  },
  copy: { flex: 1, paddingTop: 3 },
  benefitTitle: {
    color: "#202020",
    fontSize: 33,
    lineHeight: 39,
    fontWeight: "500",
    letterSpacing: -0.5,
  },
  description: {
    color: "#71716d",
    fontSize: 25,
    lineHeight: 36,
    marginTop: 10,
  },
  actions: { marginTop: 170, gap: 20 },
  primaryButton: {
    minHeight: 105,
    borderRadius: 17,
    backgroundColor: "#ffb619",
    alignItems: "center",
    justifyContent: "center",
  },
  primaryText: { color: "#171717", fontSize: 31, fontWeight: "500" },
  secondaryButton: {
    minHeight: 105,
    borderRadius: 17,
    borderWidth: 2,
    borderColor: "#deded9",
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryText: { color: "#242424", fontSize: 31, fontWeight: "500" },
});

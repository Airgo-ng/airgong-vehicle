import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "../../lib/icons";
import { useAuth, type VehicleBusiness } from "../../context/auth-context";

type Business = VehicleBusiness;

const options: {
  id: Business;
  title: string;
  description: string;
  icon: string;
}[] = [
  {
    id: "driving",
    title: "Driving",
    description: "Pick up passengers in your own car",
    icon: "bus-outline",
  },
  {
    id: "car-hire",
    title: "Car hire",
    description: "Rent out cars with a driver",
    icon: "car-outline",
  },
  {
    id: "dispatch",
    title: "Dispatch rider",
    description: "Deliver packages with Airgo Send",
    icon: "cube-outline",
  },
];

export function BusinessScreen() {
  const router = useRouter();
  const { registration, updateRegistration } = useAuth();
  const [selected, setSelected] = useState<Business>(registration.business);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.page}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          accessibilityLabel="Go back"
          accessibilityRole="button"
          onPress={() =>
            router.canGoBack() ? router.back() : router.replace("/auth/signup")
          }
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={34} color="#202020" />
        </Pressable>
        <Progress />
        <Text style={styles.title}>What is your business?</Text>
        <Text style={styles.subtitle}>
          Choose the vehicle service you want to set up. You can use the same Airgo account for other Airgo services.
        </Text>
        <View style={styles.options}>
          {options.map((option) => {
            const isSelected = selected === option.id;
            return (
              <Pressable
                key={option.id}
                accessibilityRole="radio"
                accessibilityState={{ selected: isSelected }}
                onPress={() => setSelected(option.id)}
                style={[styles.option, isSelected && styles.selectedOption]}
              >
                <View
                  style={[styles.iconBox, isSelected && styles.selectedIconBox]}
                >
                  <Ionicons
                    name={option.icon}
                    size={30}
                    color={isSelected ? "#fff" : "#73736f"}
                  />
                </View>
                <View style={styles.optionCopy}>
                  <Text style={styles.optionTitle}>{option.title}</Text>
                  <Text style={styles.optionDescription}>
                    {option.description}
                  </Text>
                </View>
                <View
                  style={[styles.radio, isSelected && styles.radioSelected]}
                >
                  {isSelected && <View style={styles.radioDot} />}
                </View>
              </Pressable>
            );
          })}
        </View>
        <Pressable
          accessibilityRole="button"
          style={styles.continueButton}
          onPress={() => {
            updateRegistration({ business: selected });
            router.push(
              selected === "car-hire"
                ? {
                    pathname: "/auth/verify-vehicles",
                    params: { role: "car-hire" },
                  }
                : "/auth/verify-driving",
            );
          }}
        >
          <Text style={styles.continueText}>Continue</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

function Progress() {
  return (
    <View style={styles.progress} accessibilityLabel="Step 2 of 4">
      {[0, 1, 2, 3].map((step) => (
        <View
          key={step}
          style={[styles.progressItem, step < 2 && styles.progressActive]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#fff" },
  page: { flexGrow: 1, paddingHorizontal: 32, paddingTop: 32, paddingBottom: 56 },
  backButton: {
    width: 40,
    height: 42,
    justifyContent: "center",
    marginBottom: 22,
  },
  progress: { flexDirection: "row", gap: 12, marginBottom: 20 },
  progressItem: {
    flex: 1,
    height: 8,
    borderRadius: 5,
    backgroundColor: "#efefec",
  },
  progressActive: { backgroundColor: "#080891" },
  title: {
    color: "#1f1f1f",
    fontSize: 30,
    lineHeight: 38,
    fontWeight: "600",
    letterSpacing: -0.1,
  },
  subtitle: { color: "#72726e", fontSize: 16, lineHeight: 25, marginTop: 2 },
  options: { gap: 20, marginTop: 46 },
  option: {
    minHeight: 50,
    borderWidth: 2,
    borderColor: "#deded9",
    borderRadius: 24,
    padding: 15,
    flexDirection: "row",
    alignItems: "center",
  },
  selectedOption: { borderColor: "#080891", backgroundColor: "#e9e9f5" },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: "#f7f8fa",
    alignItems: "center",
    justifyContent: "center",
  },
  selectedIconBox: { backgroundColor: "#080891" },
  optionCopy: { flex: 1, marginLeft: 24 },
  optionTitle: { color: "#202020", fontSize: 20, lineHeight: 28 },
  optionDescription: {
    color: "#72726e",
    fontSize: 15,
    lineHeight: 20,
    marginTop: 8,
  },
  radio: {
    width: 20,
    height: 20,
    marginBottom: 28,
    borderRadius: 24,
    borderWidth: 3,
    borderColor: "#deded9",
    alignItems: "center",
    justifyContent: "center",
  },
  radioSelected: {
    borderColor: "#080891",
    backgroundColor: "#080891",
    borderWidth: 11,
  },
  radioDot: { width: 13, height: 13, borderRadius: 9, backgroundColor: "#fff" },
  continueButton: {
    minHeight: 70,
    borderRadius: 17,
    backgroundColor: "#ffb619",
    alignItems: "center",
    justifyContent: "center",
    marginTop: "auto",
  },
  continueText: { color: "#171717", fontSize: 20, fontWeight: "500" },
});

export default BusinessScreen;

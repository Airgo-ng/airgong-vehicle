import { useRouter } from "expo-router";
import { useState } from "react";
import {
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "../../lib/icons";

export default function VehicleScreen() {
  const router = useRouter();
  const [vehicle, setVehicle] = useState({ make: "", colour: "", plate: "" });
  const update = (key: keyof typeof vehicle, value: string) =>
    setVehicle((current) => ({ ...current, [key]: value }));

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.page}>
        <Pressable
          accessibilityLabel="Go back"
          accessibilityRole="button"
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={34} color="#202020" />
        </Pressable>
        <View style={styles.progress} accessibilityLabel="Step 4 of 5">
          {[0, 1, 2, 3].map((step) => (
            <View
              key={step}
              style={[styles.progressItem, styles.progressActive]}
            />
          ))}
        </View>
        <Text style={styles.title}>Your vehicle</Text>
        <Text style={styles.subtitle}>
          Passengers see this before they book with you.
        </Text>
        <View style={styles.fields}>
          <Field
            label="MAKE AND MODEL"
            placeholder="e.g. Toyota Corolla"
            value={vehicle.make}
            onChangeText={(value) => update("make", value)}
          />
          <Field
            label="COLOUR"
            placeholder="e.g. Gold"
            value={vehicle.colour}
            onChangeText={(value) => update("colour", value)}
          />
          <Field
            label="PLATE NUMBER"
            placeholder="e.g. EU466JKA"
            value={vehicle.plate}
            onChangeText={(value) => update("plate", value)}
            autoCapitalize="characters"
          />
        </View>
        <Pressable
          accessibilityRole="button"
          style={styles.button}
          onPress={() => router.push("/auth/review")}
        >
          <Text style={styles.buttonText}>Continue</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

function Field({
  label,
  ...props
}: { label: string } & React.ComponentProps<typeof TextInput>) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        {...props}
        placeholderTextColor="#969691"
        style={styles.input}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#fff" },
  page: { flex: 1, paddingHorizontal: 32, paddingTop: 32, paddingBottom: 56 },
  backButton: {
    width: 40,
    height: 42,
    justifyContent: "center",
    marginBottom: 22,
  },
  progress: { flexDirection: "row", gap: 12, marginBottom: 56 },
  progressItem: {
    flex: 1,
    height: 8,
    borderRadius: 5,
    backgroundColor: "#efefec",
  },
  progressActive: { backgroundColor: "#080891" },
  title: {
    color: "#1f1f1f",
    fontSize: 56,
    lineHeight: 65,
    fontWeight: "600",
    letterSpacing: -1.8,
  },
  subtitle: { color: "#72726e", fontSize: 30, lineHeight: 42, marginTop: 20 },
  fields: { gap: 32, marginTop: 50 },
  field: { gap: 14 },
  label: { color: "#8b8b86", fontSize: 20, fontWeight: "500" },
  input: {
    height: 98,
    borderWidth: 2,
    borderColor: "#deded9",
    borderRadius: 18,
    paddingHorizontal: 24,
    color: "#202020",
    fontSize: 29,
  },
  button: {
    minHeight: 104,
    borderRadius: 17,
    backgroundColor: "#ffb619",
    alignItems: "center",
    justifyContent: "center",
    marginTop: "auto",
  },
  buttonText: { color: "#171717", fontSize: 31, fontWeight: "500" },
});

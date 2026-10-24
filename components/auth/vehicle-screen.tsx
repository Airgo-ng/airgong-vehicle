import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "../../lib/icons";
import { colors } from "../theme";
import { useAuth } from "../../context/auth-context";

export default function VehicleScreen() {
  const router = useRouter();
  const { registration, submitRegistration, updateRegistration } = useAuth();
  const { vehicle } = registration;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const update = (key: keyof typeof vehicle, value: string) =>
    updateRegistration({ vehicle: { ...vehicle, [key]: value } });

  const submit = async () => {
    setError("");
    if (
      !vehicle.make.trim() ||
      !vehicle.colour.trim() ||
      !vehicle.plate.trim()
    ) {
      setError("Complete all vehicle details.");
      return;
    }
    setLoading(true);
    try {
      const result = await submitRegistration();
      router.replace({
        pathname: "/auth/review",
        params: { role: registration.business, ...(result.needsEmailVerification ? { verify: "1" } : {}) },
      });
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Unable to submit your application.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.page}>
        <Pressable
          accessibilityLabel="Go back"
          accessibilityRole="button"
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={29} color="#202020" />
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
        {error ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {error}
          </Text>
        ) : null}
        <Pressable
          accessibilityRole="button"
          disabled={loading}
          style={[styles.button, loading && styles.disabledButton]}
          onPress={submit}
        >
          <Text style={styles.buttonText}>
            {loading ? "Submitting…" : "Submit for review"}
          </Text>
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
        placeholderTextColor={colors.placeholder}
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
  progress: { flexDirection: "row", gap: 12, marginBottom: 30 },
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
  subtitle: { color: "#72726e", fontSize: 16, lineHeight: 25, marginTop: 10 },
  fields: { gap: 32, marginTop: 50 },
  field: { gap: 14 },
  label: { color: "#8b8b86", fontSize: 16, fontWeight: "500" },
  input: {
    height: 60,
    borderWidth: 2,
    borderColor: "#deded9",
    borderRadius: 18,
    paddingHorizontal: 24,
    color: "#202020",
    fontSize: 16,
  },
  button: {
    minHeight: 70,
    borderRadius: 17,
    backgroundColor: "#ffb619",
    alignItems: "center",
    justifyContent: "center",
    marginTop: "auto",
  },
  buttonText: { color: "#171717", fontSize: 20, fontWeight: "500" },
  error: { color: "#b42318", fontSize: 14, marginTop: 18 },
  disabledButton: { opacity: 0.6 },
});

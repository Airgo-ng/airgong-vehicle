import { useRouter } from "expo-router";
import { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "../../lib/icons";
import { colors } from "../theme";
import { useAuth } from "../../context/auth-context";

const steps = [0, 1, 2, 3, 4];

export function SignupScreen() {
  const router = useRouter();
  const { registration, updateRegistration } = useAuth();
  const [error, setError] = useState("");

  const submit = () => {
    setError("");
    if (registration.name.trim().length < 2)
      return setError("Enter your full name.");
    if (!registration.city.trim()) return setError("Enter your city.");
    router.push("/auth/role");
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.page}
        keyboardShouldPersistTaps="handled"
      >
        <Pressable
          accessibilityLabel="Go back"
          accessibilityRole="button"
          onPress={() =>
            router.canGoBack() ? router.back() : router.replace("/auth")
          }
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={29} color="#202020" />
        </Pressable>
        <View style={styles.progress} accessibilityLabel="Step 1 of 5">
          {steps.map((step) => (
            <View
              key={step}
              style={[styles.progressItem, step === 0 && styles.progressActive]}
            />
          ))}
        </View>
        <Text style={styles.title}>Create your account</Text>
        <Text style={styles.subtitle}>
          Tell us your name and city to get started.
        </Text>
        <View style={styles.form}>
          <Field
            label="FULL NAME"
            placeholder="As it appears on your ID"
            value={registration.name}
            onChangeText={(name) => updateRegistration({ name })}
          />
          <Field
            label="CITY"
            placeholder="Abuja"
            value={registration.city}
            onChangeText={(city) => updateRegistration({ city })}
          />
        </View>
        {error ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {error}
          </Text>
        ) : null}
        <Pressable
          accessibilityRole="button"
          style={styles.continueButton}
          onPress={submit}
        >
          <Text style={styles.continueText}>Continue</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

function Field({
  label,
  placeholder,
  keyboardType,
  secureTextEntry,
  trailingIcon,
  onTrailingPress,
  active,
  value,
  onChangeText,
}: {
  label: string;
  placeholder: string;
  keyboardType?: "phone-pad" | "email-address";
  secureTextEntry?: boolean;
  trailingIcon?: string;
  onTrailingPress?: () => void;
  active?: boolean;
  value: string;
  onChangeText: (value: string) => void;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.inputWrap, active && styles.activeInput]}>
        <TextInput
          accessibilityLabel={label}
          placeholder={placeholder}
          placeholderTextColor={colors.placeholder}
          keyboardType={keyboardType}
          secureTextEntry={secureTextEntry}
          style={styles.input}
          autoCapitalize={label === "EMAIL" ? "none" : "sentences"}
          value={value}
          onChangeText={onChangeText}
        />
        <Pressable
          accessibilityLabel={
            secureTextEntry
              ? `Show ${label.toLowerCase()}`
              : `Hide ${label.toLowerCase()}`
          }
          accessibilityRole="button"
          onPress={onTrailingPress}
          disabled={!onTrailingPress}
        >
          {trailingIcon && (
            <Ionicons name={trailingIcon} size={20} color="#92928f" />
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#fff" },
  page: { paddingHorizontal: 32, paddingTop: 32, paddingBottom: 56 },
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
    lineHeight: 65,
    fontWeight: "600",
    letterSpacing: -0.1,
  },
  subtitle: { color: "#72726e", fontSize: 18, lineHeight: 25, marginTop: 2 },
  form: { gap: 28, marginTop: 30 },
  field: { gap: 14 },
  label: { color: "#8b8b87", fontSize: 15, lineHeight: 24 },
  inputWrap: {
    minHeight: 30,
    borderWidth: 2,
    borderColor: "#deded9",
    borderRadius: 17,
    paddingHorizontal: 22,
    flexDirection: "row",
    alignItems: "center",
  },
  activeInput: { borderColor: "#080891" },
  input: { flex: 1, color: "#242424", fontSize: 16, paddingVertical: 12 },
  continueButton: {
    minHeight: 70,
    borderRadius: 17,
    backgroundColor: "#ffb619",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 70,
  },
  continueText: { color: "#171717", fontSize: 20, fontWeight: "500" },
  error: { color: "#b42318", fontSize: 14, marginTop: 18 },
});

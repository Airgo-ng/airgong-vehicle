import { useRouter } from "expo-router";
import { useState } from "react";
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "../../lib/icons";

const steps = [0, 1, 2, 3, 4];

export function SignupScreen() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);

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
          One form. Passengers pay you directly, so we do not need your bank
          details.
        </Text>
        <View style={styles.form}>
          <Field label="FULL NAME" placeholder="As it appears on your ID" />
          <Field
            label="PHONE NUMBER"
            placeholder="0803 123 4567"
            keyboardType="phone-pad"
          />
          <Field label="CITY" placeholder="Abuja" />
          <Field
            label="EMAIL"
            placeholder="you@email.com"
            keyboardType="email-address"
            active
          />
          <Field
            label="PASSWORD"
            placeholder="At least 8 characters"
            secureTextEntry={!showPassword}
            trailingIcon={showPassword ? "eye-outline" : "eye-off-outline"}
            onTrailingPress={() => setShowPassword((visible) => !visible)}
          />
          <Field
            label="CONFIRM PASSWORD"
            placeholder="Repeat your password"
            secureTextEntry={!showConfirmation}
            trailingIcon={showConfirmation ? "eye-outline" : "eye-off-outline"}
            onTrailingPress={() => setShowConfirmation((visible) => !visible)}
          />
        </View>
        <Pressable
          accessibilityRole="button"
          style={styles.continueButton}
          onPress={() => router.push("/auth/role")}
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
}: {
  label: string;
  placeholder: string;
  keyboardType?: "phone-pad" | "email-address";
  secureTextEntry?: boolean;
  trailingIcon?: string;
  onTrailingPress?: () => void;
  active?: boolean;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.inputWrap, active && styles.activeInput]}>
        <TextInput
          accessibilityLabel={label}
          placeholder={placeholder}
          placeholderTextColor="#92928f"
          keyboardType={keyboardType}
          secureTextEntry={secureTextEntry}
          style={styles.input}
          autoCapitalize={label === "EMAIL" ? "none" : "sentences"}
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
});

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

export function LoginScreen() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.page}
        keyboardShouldPersistTaps="handled"
        bounces={false}
      >
        <Pressable
          accessibilityLabel="Go back"
          accessibilityRole="button"
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={29} color="#202020" />
        </Pressable>
        <Text style={styles.logo}>
          Airgo<Text style={styles.logoAccent}>.ng</Text>
        </Text>
        <Text style={styles.title}>Welcome back</Text>
        <Text style={styles.subtitle}>Sign in to your partner account.</Text>
        <View style={styles.form}>
          <Field
            label="EMAIL"
            placeholder="victor@ogbhotel.com"
            keyboardType="email-address"
            active
          />
          <Field
            label="PASSWORD"
            placeholder="•••••••••"
            secureTextEntry={!showPassword}
            trailingIcon={showPassword ? "eye-off-outline" : "eye-outline"}
            onTrailingPress={() => setShowPassword((visible) => !visible)}
          />
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={() => {}}
          style={styles.forgotButton}
        >
          <Text style={styles.forgotText}>Forgot your password?</Text>
        </Pressable>
        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            style={styles.signInButton}
            onPress={() => router.replace("/(tabs)")}
          >
            <Text style={styles.signInText}>Sign in</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.replace("/auth/signup")}
          >
            <Text style={styles.partnerText}>
              New to Airgo? Become a partner
            </Text>
          </Pressable>
        </View>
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
  keyboardType?: "email-address";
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
          placeholderTextColor="#242424"
          keyboardType={keyboardType}
          secureTextEntry={secureTextEntry}
          style={styles.input}
          autoCapitalize="none"
        />
        <Pressable
          accessibilityLabel={
            secureTextEntry
              ? `Show ${label.toLowerCase()}`
              : `Hide ${label.toLowerCase()}`
          }
          accessibilityRole="button"
          hitSlop={12}
          onPress={onTrailingPress}
          disabled={!onTrailingPress}
        >
          {trailingIcon && (
            <Ionicons name={trailingIcon} size={24} color="#92928f" />
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#fff" },
  page: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 32,
  },
  backButton: {
    width: 36,
    height: 38,
    justifyContent: "center",
    marginBottom: 36,
  },
  logo: {
    color: "#050505",
    fontSize: 32,
    fontWeight: "900",
    letterSpacing: -1.8,
  },
  logoAccent: { color: "#ffb619" },
  title: {
    color: "#1f1f1f",
    fontSize: 40,
    lineHeight: 48,
    fontWeight: "600",
    letterSpacing: -1.2,
    marginTop: 20,
  },
  subtitle: { color: "#72726e", fontSize: 20, lineHeight: 28, marginTop: 12 },
  form: { gap: 20, marginTop: 38 },
  field: { gap: 8 },
  label: { color: "#8b8b87", fontSize: 14, lineHeight: 18 },
  inputWrap: {
    minHeight: 64,
    borderWidth: 2,
    borderColor: "#deded9",
    borderRadius: 14,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
  },
  activeInput: { borderColor: "#080891" },
  input: { flex: 1, color: "#242424", fontSize: 20, paddingVertical: 8 },
  forgotButton: { alignSelf: "flex-start", marginTop: 18 },
  forgotText: { color: "#080891", fontSize: 18 },
  actions: { marginTop: 102, alignItems: "center", gap: 18 },
  signInButton: {
    width: "100%",
    minHeight: 64,
    borderRadius: 14,
    backgroundColor: "#ffb619",
    alignItems: "center",
    justifyContent: "center",
  },
  signInText: { color: "#171717", fontSize: 22, fontWeight: "500" },
  partnerText: { color: "#080891", fontSize: 18 },
});

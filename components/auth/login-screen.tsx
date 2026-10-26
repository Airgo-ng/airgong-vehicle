import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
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
import { dashboardFor, useAuth } from "../../context/auth-context";
import { ApiError } from "../../lib/api-client";
import { EmailVerificationCard } from "./email-verification-card";

export function LoginScreen() {
  const router = useRouter();
  const { login, requestPasswordReset } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  // After a few seconds of waiting, say why: the server may be waking up.
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!loading) return undefined;
    const timer = setTimeout(() => setSlow(true), 6000);
    return () => { clearTimeout(timer); setSlow(false); };
  }, [loading]);
  // Set when sign-in was refused because the email is not confirmed yet.
  const [unverifiedEmail, setUnverifiedEmail] = useState("");

  const submit = async () => {
    setError("");
    setNotice("");
    setUnverifiedEmail("");
    if (!email.includes("@") || !email.includes(".")) {
      setError("Enter a valid email address.");
      return;
    }
    if (!password) {
      setError("Enter your password.");
      return;
    }
    setLoading(true);
    try {
      const user = await login(email.trim().toLowerCase(), password);
      router.replace(dashboardFor(user));
    } catch (reason) {
      const data = reason instanceof ApiError && reason.data && typeof reason.data === "object"
        ? reason.data as { code?: string; email?: string } : undefined;
      if (reason instanceof ApiError && reason.status === 403
        && (data?.code === "EMAIL_NOT_VERIFIED" || /verify your email/i.test(reason.message))) {
        setUnverifiedEmail(data?.email || email.trim().toLowerCase());
      } else {
        setError(reason instanceof Error ? reason.message : "Unable to sign in.");
      }
    } finally {
      setLoading(false);
    }
  };

  const forgotPassword = async () => {
    setError("");
    setNotice("");
    if (!email.trim()) {
      setError("Enter your email address first.");
      return;
    }
    setLoading(true);
    try {
      setNotice(await requestPasswordReset(email));
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Unable to request a reset.",
      );
    } finally {
      setLoading(false);
    }
  };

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
            placeholder="you@example.com"
            keyboardType="email-address"
            active
            value={email}
            onChangeText={(value) => { setEmail(value); setUnverifiedEmail(""); }}
          />
          <Field
            label="PASSWORD"
            placeholder="•••••••••"
            secureTextEntry={!showPassword}
            trailingIcon={showPassword ? "eye-off-outline" : "eye-outline"}
            onTrailingPress={() => setShowPassword((visible) => !visible)}
            value={password}
            onChangeText={setPassword}
            onSubmitEditing={submit}
          />
        </View>
        {error ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {error}
          </Text>
        ) : null}
        {notice ? <Text style={styles.notice}>{notice}</Text> : null}
        {loading && slow ? <Text style={styles.notice}>Still working. Airgo may be waking up, which can take up to a minute. Please keep the app open.</Text> : null}
        {unverifiedEmail ? (
          <EmailVerificationCard
            email={unverifiedEmail}
            intro="Your email address isn't confirmed yet, so you can't sign in."
            doneText="Email confirmed. Tap Sign in again."
          />
        ) : null}
        <Pressable
          accessibilityRole="button"
          onPress={forgotPassword}
          style={styles.forgotButton}
        >
          <Text style={styles.forgotText}>Forgot your password?</Text>
        </Pressable>
        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            disabled={loading}
            style={[styles.signInButton, loading && styles.disabledButton]}
            onPress={submit}
          >
            <Text style={styles.signInText}>
              {loading ? "Please wait…" : "Sign in"}
            </Text>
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
  value,
  onChangeText,
  onSubmitEditing,
}: {
  label: string;
  placeholder: string;
  keyboardType?: "email-address";
  secureTextEntry?: boolean;
  trailingIcon?: string;
  onTrailingPress?: () => void;
  active?: boolean;
  value: string;
  onChangeText: (value: string) => void;
  onSubmitEditing?: () => void;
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
          autoCapitalize="none"
          value={value}
          onChangeText={onChangeText}
          onSubmitEditing={onSubmitEditing}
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
  error: { color: "#b42318", fontSize: 14, marginTop: 12 },
  notice: { color: "#178f5d", fontSize: 14, marginTop: 12 },
  disabledButton: { opacity: 0.6 },
});

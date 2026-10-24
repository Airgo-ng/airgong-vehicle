import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { resendVerificationEmail, verifyEmailCode } from "../../lib/email-verification";
import { Ionicons } from "../../lib/icons";

const RESEND_WAIT_SECONDS = 30;

/**
 * "Check your email": new partners must confirm their email before they can sign in. Shows where the
 * email went, lets them type the code from it (or they can tap its link), and resend it.
 */
export function EmailVerificationCard({ email, onVerified, intro, doneText }: {
  email: string;
  onVerified?: () => void;
  /** Shown once the email is confirmed. */
  doneText?: string;
  /** Replaces the first sentence, e.g. when shown on the sign-in screen. */
  intro?: string;
}) {
  const [code, setCode] = useState("");
  const [verified, setVerified] = useState(false);
  const [busy, setBusy] = useState<"verify" | "resend" | null>(null);
  const [message, setMessage] = useState<{ tone: "error" | "info"; text: string } | null>(null);
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait((seconds) => seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const verify = async () => {
    const typed = code.replace(/[\s-]/g, "");
    if (typed.length < 6) {
      setMessage({ tone: "error", text: "Enter the code from the email." });
      return;
    }
    setBusy("verify");
    setMessage(null);
    try {
      await verifyEmailCode(typed);
      setVerified(true);
      onVerified?.();
    } catch (reason) {
      setMessage({ tone: "error", text: reason instanceof Error && /invalid|expired/i.test(reason.message)
        ? "That code is wrong or has expired. Check the latest email, or tap Resend email."
        : reason instanceof Error ? reason.message : "Could not check the code." });
    } finally {
      setBusy(null);
    }
  };

  const resend = async () => {
    setBusy("resend");
    setMessage(null);
    try {
      await resendVerificationEmail(email);
      setWait(RESEND_WAIT_SECONDS);
      setMessage({ tone: "info", text: `We sent a new email to ${email}. Use the newest one; earlier codes stop working.` });
    } catch (reason) {
      const text = reason instanceof Error ? reason.message : "Could not send the email.";
      if (/already verified/i.test(text)) {
        setVerified(true);
        onVerified?.();
      } else {
        setMessage({ tone: "error", text });
      }
    } finally {
      setBusy(null);
    }
  };

  if (verified) {
    return (
      <View style={[styles.card, styles.doneCard]}>
        <Ionicons name="checkmark-circle-outline" size={22} color="#15945e" />
        <Text style={styles.doneText}>{doneText || "Email confirmed. You can sign in once Airgo approves your documents."}</Text>
      </View>
    );
  }

  return (
    <View style={styles.card}>
      <View style={styles.titleRow}>
        <Ionicons name="alert-circle-outline" size={20} color="#c98900" />
        <Text style={styles.title}>Check your email</Text>
      </View>
      <Text style={styles.body}>
        {intro || "Confirm your email address. You can't sign in until you do."} We sent a link and a code to{" "}
        <Text style={styles.email}>{email}</Text>. Tap the link in the email, or type the code here. Check your spam folder if you can't find it.
      </Text>
      <View style={styles.codeRow}>
        <TextInput
          accessibilityLabel="Verification code"
          placeholder="Code from the email"
          placeholderTextColor="#a3a39e"
          value={code}
          onChangeText={(value) => setCode(value.toUpperCase())}
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={12}
          style={styles.input}
          onSubmitEditing={() => void verify()}
        />
        <Pressable accessibilityRole="button" disabled={busy !== null} onPress={() => void verify()} style={[styles.verify, busy !== null && styles.disabled]}>
          {busy === "verify" ? <ActivityIndicator color="#171717" size="small" /> : <Text style={styles.verifyText}>Confirm</Text>}
        </Pressable>
      </View>
      {message ? <Text style={message.tone === "error" ? styles.error : styles.info}>{message.text}</Text> : null}
      <Pressable accessibilityRole="button" disabled={busy !== null || wait > 0} onPress={() => void resend()} hitSlop={8}>
        <Text style={[styles.resend, (busy !== null || wait > 0) && styles.resendDisabled]}>
          {busy === "resend" ? "Sending…" : wait > 0 ? `Resend email (${wait}s)` : "Didn't get it? Resend email"}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: "#fff", borderRadius: 24, padding: 20, marginTop: 24, gap: 12, borderWidth: 2, borderColor: "#f2d9a3" },
  doneCard: { flexDirection: "row", alignItems: "center", gap: 10, borderColor: "#bfe5d1" },
  doneText: { flex: 1, color: "#15945e", fontSize: 14, lineHeight: 20 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  title: { color: "#1f1f1f", fontSize: 18, fontWeight: "600" },
  body: { color: "#5f5f5b", fontSize: 14, lineHeight: 21 },
  email: { color: "#1f1f1f", fontWeight: "600" },
  codeRow: { flexDirection: "row", gap: 10 },
  input: { flex: 1, height: 50, borderWidth: 2, borderColor: "#deded9", borderRadius: 14, paddingHorizontal: 16, color: "#202020", fontSize: 17, letterSpacing: 2 },
  verify: { minWidth: 96, height: 50, borderRadius: 14, backgroundColor: "#ffb619", alignItems: "center", justifyContent: "center", paddingHorizontal: 14 },
  verifyText: { color: "#171717", fontSize: 16, fontWeight: "600" },
  disabled: { opacity: 0.6 },
  error: { color: "#b42318", fontSize: 13, lineHeight: 18 },
  info: { color: "#15945e", fontSize: 13, lineHeight: 18 },
  resend: { color: "#080891", fontSize: 14, fontWeight: "600" },
  resendDisabled: { color: "#9a9a96" },
});

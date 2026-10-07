import type { PropsWithChildren } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "../lib/icons";
import { colors } from "./theme";

/** A plain page with a back arrow, a scrollable body and a button pinned above the phone's nav bar. */
export function FormPage({ title, onBack, children, action, actionLabel, busy = false, disabled = false }: PropsWithChildren<{
  title: string; onBack: () => void; action: () => void; actionLabel: string; busy?: boolean; disabled?: boolean;
}>) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={[styles.page, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable accessibilityLabel="Go back" hitSlop={12} onPress={onBack}><Ionicons name="arrow-back" size={24} color={colors.ink} /></Pressable>
        <Text numberOfLines={1} style={styles.title}>{title}</Text>
      </View>
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">{children}</ScrollView>
      <View style={[styles.footer, { paddingBottom: Math.max(16, insets.bottom + 8) }]}>
        <Pressable accessibilityRole="button" disabled={busy || disabled} onPress={action} style={[styles.button, (busy || disabled) && styles.disabled]}>
          {busy ? <ActivityIndicator color={colors.ink} /> : <Text maxFontSizeMultiplier={1.3} style={styles.buttonText}>{actionLabel}</Text>}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

export function FormField({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput placeholderTextColor={colors.placeholder} {...props} style={[styles.input, props.editable === false && styles.readOnly]} />
    </View>
  );
}

export function FormNote({ children, tone = "muted" }: PropsWithChildren<{ tone?: "muted" | "error" | "success" }>) {
  return <Text style={[styles.note, tone === "error" && styles.error, tone === "success" && styles.success]}>{children}</Text>;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: "row", alignItems: "center", gap: 16, paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: colors.line, backgroundColor: colors.white },
  title: { flex: 1, color: colors.ink, fontSize: 18, fontWeight: "600" },
  body: { padding: 20, gap: 16 },
  field: { gap: 6 },
  label: { color: colors.muted, fontSize: 12, letterSpacing: 0.4 },
  input: { minHeight: 50, paddingHorizontal: 14, borderWidth: 1, borderColor: colors.line, borderRadius: 12, backgroundColor: colors.white, color: colors.ink, fontSize: 16 },
  readOnly: { backgroundColor: "#f0f0ec", color: colors.muted },
  note: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  error: { color: "#b42318" },
  success: { color: colors.green },
  footer: { paddingHorizontal: 20, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.line, backgroundColor: colors.white },
  button: { minHeight: 54, alignItems: "center", justifyContent: "center", borderRadius: 14, backgroundColor: colors.yellow },
  buttonText: { color: colors.ink, fontSize: 17, fontWeight: "600" },
  disabled: { opacity: 0.55 },
});

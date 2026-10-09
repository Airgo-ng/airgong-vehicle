import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { driverApi } from "../lib/driver-api";
import { Ionicons } from "../lib/icons";
import { colors } from "./theme";

const FALLBACK_OPTIONS = [2, 5, 10, 15, 20];

/** Lets a driver or dispatch rider choose how far from a pickup they want to receive requests. */
export function RequestRadiusCard({ token, onChanged }: { token: string; onChanged?: () => void }) {
  const [radius, setRadius] = useState<number | null>(null);
  const [options, setOptions] = useState<number[]>(FALLBACK_OPTIONS);
  const [saving, setSaving] = useState<number | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token) return;
    let active = true;
    driverApi.requestRadius(token).then((result) => {
      if (!active) return;
      setRadius(result.requestRadiusKm);
      if (result.options?.length) setOptions(result.options);
    }).catch(() => { if (active) setRadius(5); });
    return () => { active = false; };
  }, [token]);

  const choose = async (km: number) => {
    if (km === radius || saving !== null) return;
    setSaving(km);
    setError("");
    try {
      const result = await driverApi.setRequestRadius(token, km);
      setRadius(result.requestRadiusKm);
      onChanged?.();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save your distance.");
    } finally {
      setSaving(null);
    }
  };

  return (
    <View style={local.card}>
      <View style={local.header}>
        <Ionicons name="navigate-outline" size={20} color={colors.navy} />
        <View style={local.copy}>
          <Text style={local.title}>Request distance</Text>
          <Text style={local.subtitle}>
            {radius === null ? "Loading…" : `You get requests with a pickup within ${radius} km of you.`}
          </Text>
        </View>
      </View>
      <View style={local.options} accessibilityRole="radiogroup">
        {options.map((km) => {
          const selected = km === radius;
          return (
            <Pressable key={km} accessibilityRole="radio" accessibilityState={{ selected }} accessibilityLabel={`${km} kilometres`}
              disabled={radius === null || saving !== null} onPress={() => void choose(km)}
              style={[local.option, selected && local.optionSelected]}>
              {saving === km ? <ActivityIndicator size="small" color={colors.white} /> : (
                <Text style={[local.optionText, selected && local.optionTextSelected]}>{km} km</Text>
              )}
            </Pressable>
          );
        })}
      </View>
      {error ? <Text style={local.error}>{error}</Text> : null}
    </View>
  );
}

const local = StyleSheet.create({
  card: { marginTop: 12, padding: 14, borderRadius: 15, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line },
  header: { flexDirection: "row", alignItems: "center", gap: 12 },
  copy: { flex: 1 },
  title: { color: colors.ink, fontSize: 15, fontWeight: "700" },
  subtitle: { marginTop: 2, color: colors.muted, fontSize: 13, lineHeight: 18 },
  options: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12 },
  option: { minWidth: 56, height: 38, paddingHorizontal: 12, borderRadius: 19, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.line, backgroundColor: colors.background },
  optionSelected: { backgroundColor: colors.navy, borderColor: colors.navy },
  optionText: { color: colors.ink, fontSize: 14, fontWeight: "600" },
  optionTextSelected: { color: colors.white },
  error: { marginTop: 8, color: colors.alert, fontSize: 13 },
});

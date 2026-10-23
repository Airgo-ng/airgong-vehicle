import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { useAuth } from "../context/auth-context";
import { driverApi } from "../lib/driver-api";
import { Ionicons } from "../lib/icons";
import { colors, styles } from "./theme";

/**
 * "How was Ada?" — the driver or rider rates the customer after the trip. A tap saves straight away
 * (tapping another star changes it), so the rating is kept even if they leave without pressing a button.
 */
export function CustomerRating({ bookingId, name }: { bookingId?: string; name: string }) {
  const { token } = useAuth();
  const [score, setScore] = useState(0);
  const [saving, setSaving] = useState(false);
  const [state, setState] = useState<"idle" | "saved" | "error">("idle");

  // Coming back to a finished trip shows the stars already given.
  useEffect(() => {
    if (!token || !bookingId) return;
    let active = true;
    driverApi.myTripRating(token, bookingId)
      .then(({ rating }) => {
        if (active && rating?.score) {
          setScore((current) => current || rating.score);
          setState((current) => (current === "idle" ? "saved" : current));
        }
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, [token, bookingId]);

  const rate = async (stars: number) => {
    setScore(stars);
    if (!token || !bookingId) return;
    setSaving(true);
    setState("idle");
    try {
      await driverApi.rateCustomer(token, bookingId, stars);
      setState("saved");
    } catch {
      setState("error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.ratingCard}>
      <Text style={styles.ratingPrompt}>How was {name}?</Text>
      <View style={styles.stars}>
        {[1, 2, 3, 4, 5].map((star) => (
          <Pressable
            key={star}
            accessibilityRole="button"
            accessibilityLabel={`${star} star${star === 1 ? "" : "s"}`}
            accessibilityState={{ selected: star <= score }}
            disabled={!bookingId || saving}
            onPress={() => void rate(star)}
            hitSlop={6}
          >
            <Ionicons name="star" size={26} color={star <= score ? colors.yellow : "#c9cbd3"} fill={star <= score ? colors.yellow : "transparent"} />
          </Pressable>
        ))}
      </View>
      {saving ? (
        <ActivityIndicator size="small" color={colors.muted} style={{ marginTop: 12 }} />
      ) : (
        <Text style={{ marginTop: 12, fontSize: 12, textAlign: "center", color: state === "error" ? "#b42318" : colors.muted }}>
          {state === "saved"
            ? `Thanks! You gave ${name} ${score} star${score === 1 ? "" : "s"}. Tap to change.`
            : state === "error"
              ? "Your rating was not saved. Tap a star to try again."
              : "Tap a star to rate. Airgo uses this to keep trips safe."}
        </Text>
      )}
    </View>
  );
}

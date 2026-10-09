import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "../lib/icons";
import { driverApi, type FareNegotiation } from "../lib/driver-api";
import { formatCountdown, replyDeadline, useSecondsLeft } from "../lib/use-countdown";
import { colors } from "./theme";

const money = (value: number) => `₦${Math.round(value).toLocaleString()}`;
const fareOf = (offer: FareNegotiation) => Number(String(offer.totalPrice || "0").replace(/[^0-9.]/g, "")) || 0;

function routePart(address: string | undefined, label: "From" | "To") {
  const match = address?.match(new RegExp(`${label}:\\s*([^|]+)`));
  return (match?.[1] || "").trim();
}

/** A passenger's counter-offer (answer it) or the driver's own counter (waiting for the passenger). */
export function FareNegotiationCard({ offer, token, onChanged }: { offer: FareNegotiation; token: string; onChanged: () => void }) {
  const fare = fareOf(offer);
  const waitingForPassenger = offer.offerStatus === "Pending Client";
  const [counter, setCounter] = useState("");
  const [busy, setBusy] = useState<"accept" | "reject" | "counter" | null>(null);
  const [error, setError] = useState("");
  const pickup = routePart(offer.deliveryAddress, "From");
  const dropoff = routePart(offer.deliveryAddress, "To");
  const counterFare = Number(counter.replace(/\D/g, "")) || 0;
  // Each side gets two counter-offers; after that the other side can only accept or decline.
  const canCounter = (offer.driverCounterCount ?? 0) < 2;
  const customersFinal = (offer.clientCounterCount ?? 0) >= 2;
  const secondsLeft = useSecondsLeft(waitingForPassenger ? replyDeadline(offer.negotiationUpdatedAt || offer.updatedAt) : null);

  const respond = async (action: "accept" | "reject" | "counter") => {
    if (busy) return;
    setBusy(action);
    setError("");
    try {
      await driverApi.respondToOffer(token, offer._id, action, action === "counter" ? counterFare : undefined);
      onChanged();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not send your answer.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.heading}>
        <Ionicons name="navigate-outline" size={20} color={colors.navy} />
        <Text style={styles.title}>{waitingForPassenger ? "Waiting for the customer" : `${offer.clientName?.split(" ")[0] || "Customer"} ${customersFinal ? "sent a final offer" : "countered"}`}</Text>
        <Text style={styles.fare}>{money(fare)}</Text>
      </View>
      {pickup ? <Text numberOfLines={2} style={styles.route}>From {pickup}</Text> : null}
      {dropoff ? <Text numberOfLines={2} style={styles.route}>To {dropoff}</Text> : null}
      {waitingForPassenger ? (
        <>
          <Text style={styles.note}>
            You offered {money(fare)}. {secondsLeft === null ? "We will tell you when the customer answers."
              : secondsLeft > 0 ? `If the customer doesn't answer, it cancels in ${formatCountdown(secondsLeft)}.`
                : "The customer didn't answer, so this offer is being cancelled."}
          </Text>
          <Pressable disabled={Boolean(busy)} hitSlop={8} onPress={() => void respond("reject")}>
            <Text style={styles.decline}>{busy === "reject" ? "Cancelling…" : "Cancel offer"}</Text>
          </Pressable>
        </>
      ) : (
        <>
          <Pressable disabled={Boolean(busy)} onPress={() => void respond("accept")} style={[styles.accept, busy && styles.disabled]}>
            {busy === "accept" ? <ActivityIndicator color={colors.white} /> : <Text style={styles.acceptText}>Accept {money(fare)}</Text>}
          </Pressable>
          {!canCounter ? <Text style={styles.note}>You have used both of your counter-offers. Accept or decline this price.</Text> : null}
          {canCounter ? <View style={styles.counterRow}>
            <TextInput
              keyboardType="number-pad"
              onChangeText={setCounter}
              placeholder="Your price"
              placeholderTextColor={colors.placeholder}
              style={styles.input}
              value={counter}
            />
            <Pressable disabled={Boolean(busy) || counterFare <= 0} onPress={() => void respond("counter")} style={[styles.counter, (busy || counterFare <= 0) && styles.disabled]}>
              {busy === "counter" ? <ActivityIndicator color={colors.ink} /> : <Text style={styles.counterText}>{(offer.driverCounterCount ?? 0) === 1 ? "Final counter" : "Counter"}</Text>}
            </Pressable>
          </View> : null}
          <Pressable disabled={Boolean(busy)} hitSlop={8} onPress={() => void respond("reject")}>
            <Text style={styles.decline}>{busy === "reject" ? "Declining…" : "Decline"}</Text>
          </Pressable>
        </>
      )}
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: 14, padding: 18, borderRadius: 20, borderWidth: 1.5, borderColor: colors.navy, backgroundColor: "#fff" },
  heading: { flexDirection: "row", alignItems: "center", gap: 9, marginBottom: 10 },
  title: { flex: 1, color: colors.ink, fontSize: 16, fontWeight: "600" },
  fare: { color: colors.navy, fontSize: 17, fontWeight: "700" },
  route: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  note: { marginTop: 12, color: colors.muted, fontSize: 13, lineHeight: 19 },
  accept: { minHeight: 48, marginTop: 14, alignItems: "center", justifyContent: "center", borderRadius: 13, backgroundColor: colors.navy },
  acceptText: { color: colors.white, fontSize: 15, fontWeight: "700" },
  counterRow: { flexDirection: "row", gap: 8, marginTop: 10 },
  input: { flex: 1, paddingHorizontal: 14, paddingVertical: 12, borderWidth: 1, borderColor: "#deded9", borderRadius: 12, color: colors.ink },
  counter: { minWidth: 100, alignItems: "center", justifyContent: "center", paddingHorizontal: 14, borderRadius: 12, backgroundColor: colors.yellow },
  counterText: { color: colors.ink, fontSize: 15, fontWeight: "600" },
  decline: { marginTop: 14, color: "#b42318", fontSize: 14, fontWeight: "600", textAlign: "center" },
  disabled: { opacity: 0.55 },
  error: { marginTop: 10, color: "#b42318", fontSize: 13 },
});

import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "../lib/icons";
import {
  driverApi,
  type AvailableRideRequest,
} from "../lib/driver-api";
import { colors } from "./theme";
import { formatCountdown, replyDeadline, useSecondsLeft } from "../lib/use-countdown";

function money(value: number) {
  return `₦${Math.round(value).toLocaleString()}`;
}

function requestAge(createdAt: string) {
  const elapsed = Math.max(0, Date.now() - new Date(createdAt).getTime());
  const minutes = Math.floor(elapsed / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  return `${hours} hr${hours === 1 ? "" : "s"} ago`;
}

export function LiveRideRequestCard({
  currentUserId,
  onAccepted,
  onChanged,
  request,
  token,
}: {
  currentUserId: string;
  onAccepted?: (bookingId: string) => void;
  onChanged: () => Promise<void> | void;
  request: AvailableRideRequest;
  token: string;
}) {
  const existingOffer = request.driverOffers?.find(
    (offer) => offer.driverId === currentUserId,
  );
  const requestedFare = Number(
    String(request.offeredPrice || "0").replace(/[^0-9.-]/g, ""),
  );
  const suggestions = useMemo(() => {
    if (!Number.isFinite(requestedFare) || requestedFare <= 0) return [];
    const rounded = Math.ceil(requestedFare / 100) * 100;
    return [...new Set([rounded, rounded + 500, rounded + 1000])];
  }, [requestedFare]);
  const [fare, setFare] = useState(existingOffer?.fare || suggestions[0] || 0);
  const [pendingAction, setPendingAction] = useState<"accept" | "bid" | "withdraw" | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  // A bid the customer doesn't pick within 10 minutes drops off; the driver can withdraw it sooner.
  const bidSecondsLeft = useSecondsLeft(existingOffer ? replyDeadline(existingOffer.createdAt) : null);

  const accept = async () => {
    if (pendingAction || requestedFare <= 0) return;
    setPendingAction("accept");
    setError("");
    setNotice("");
    try {
      const response = await driverApi.acceptRideRequest(token, request._id);
      setNotice(response.message);
      await onChanged();
      onAccepted?.(response.booking._id);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not accept the ride.");
    } finally {
      setPendingAction(null);
    }
  };

  const submit = async () => {
    if (!fare || pendingAction) return;
    setPendingAction("bid");
    setError("");
    setNotice("");
    try {
      const response = await driverApi.submitBid(token, request._id, fare);
      setNotice(response.message);
      await onChanged();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not send the bid.");
    } finally {
      setPendingAction(null);
    }
  };

  const withdraw = async () => {
    if (pendingAction) return;
    setPendingAction("withdraw");
    setError("");
    setNotice("");
    try {
      const response = await driverApi.withdrawBid(token, request._id);
      setNotice(response.message);
      await onChanged();
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Could not withdraw the bid.",
      );
    } finally {
      setPendingAction(null);
    }
  };

  return (
    <View style={cardStyles.card}>
      <View style={cardStyles.heading}>
        <Ionicons name="navigate-outline" size={23} color={colors.navy} />
        <Text style={cardStyles.distance}>
          {request.distance > 0
            ? `${request.distance.toFixed(1)} km`
            : request.city || "Ride request"}
        </Text>
        <Text style={cardStyles.age}>{requestAge(request.createdAt)}</Text>
      </View>
      <Text style={cardStyles.payment}>
        {request.paymentMethod === "Bank transfer" ? "Customer pays you by transfer" : "Customer pays you in cash"}
      </Text>

      <Route icon="radio-button-on-outline" label="PICKUP" value={request.fromAddress} />
      <Route icon="location-outline" label="DROP OFF" value={request.toAddress} />

      {requestedFare > 0 ? (
        <>
          <Text style={cardStyles.customerFare}>Customer offer: {money(requestedFare)}</Text>
          <Pressable
            disabled={pendingAction !== null}
            onPress={accept}
            style={[cardStyles.accept, pendingAction !== null && cardStyles.disabled]}
          >
            {pendingAction === "accept" ? <ActivityIndicator color={colors.white} size="small" /> : <Ionicons name="checkmark-circle-outline" size={18} color={colors.white} />}
            <Text style={cardStyles.acceptText}>{pendingAction === "accept" ? "Accepting…" : `Accept ${money(requestedFare)}`}</Text>
          </Pressable>
          <View style={cardStyles.orRow}><View style={cardStyles.orLine} /><Text style={cardStyles.orText}>{existingOffer ? "OR KEEP YOUR BID" : "OR MAKE A BID"}</Text><View style={cardStyles.orLine} /></View>
        </>
      ) : null}

      {existingOffer ? (
        <View style={cardStyles.existingBid}>
          <View style={{ flex: 1 }}>
            <Text style={cardStyles.existingBidText}>
              Your bid: {money(existingOffer.fare)}
            </Text>
            {bidSecondsLeft !== null ? (
              <Text style={cardStyles.bidExpiry}>
                {bidSecondsLeft > 0 ? `Expires in ${formatCountdown(bidSecondsLeft)} if the customer doesn't pick it` : "Expired. The customer didn't pick it."}
              </Text>
            ) : null}
          </View>
          <Pressable disabled={pendingAction !== null} onPress={withdraw}>
            <Text style={cardStyles.withdraw}>{pendingAction === "withdraw" ? "Cancelling…" : "Cancel bid"}</Text>
          </Pressable>
        </View>
      ) : (
        <>
          {suggestions.length ? (
            <View style={cardStyles.suggestions}>
              {suggestions.map((amount) => (
                <Pressable
                  key={amount}
                  onPress={() => setFare(amount)}
                  style={[
                    cardStyles.suggestion,
                    fare === amount && cardStyles.suggestionSelected,
                  ]}
                >
                  <Text
                    style={[
                      cardStyles.suggestionText,
                      fare === amount && cardStyles.suggestionTextSelected,
                    ]}
                  >
                    {money(amount)}
                  </Text>
                </Pressable>
              ))}
            </View>
          ) : null}
          <TextInput
            accessibilityLabel="Your fare"
            keyboardType="numeric"
            onChangeText={(value) =>
              setFare(Number(value.replace(/[^0-9]/g, "")) || 0)
            }
            placeholder="Enter your fare"
            placeholderTextColor={colors.placeholder}
            style={cardStyles.input}
            value={fare ? String(fare) : ""}
          />
          <Pressable
            disabled={!fare || pendingAction !== null}
            onPress={submit}
            style={[
              cardStyles.submit,
              (!fare || pendingAction !== null) && cardStyles.disabled,
            ]}
          >
            {pendingAction === "bid" ? (
              <ActivityIndicator color={colors.ink} size="small" />
            ) : null}
            <Text style={cardStyles.submitText}>
              {pendingAction === "bid" ? "Sending…" : `Send ${money(fare)} bid`}
            </Text>
          </Pressable>
        </>
      )}

      {notice ? <Text style={cardStyles.notice}>{notice}</Text> : null}
      {error ? <Text style={cardStyles.error}>{error}</Text> : null}
    </View>
  );
}

function Route({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <View style={cardStyles.route}>
      <Ionicons name={icon} size={20} color={colors.muted} />
      <View style={cardStyles.routeCopy}>
        <Text style={cardStyles.routeLabel}>{label}</Text>
        <Text numberOfLines={2} style={cardStyles.routeValue}>{value}</Text>
      </View>
    </View>
  );
}

const cardStyles = StyleSheet.create({
  card: { marginTop: 14, padding: 18, borderRadius: 20, backgroundColor: "#fff" },
  heading: { flexDirection: "row", alignItems: "center", gap: 9, marginBottom: 18 },
  distance: { flex: 1, color: colors.ink, fontSize: 17, fontWeight: "600" },
  payment: { marginTop: 6, color: colors.green, fontSize: 13, fontWeight: "600" },
  age: { color: colors.muted, fontSize: 12 },
  route: { flexDirection: "row", alignItems: "flex-start", gap: 12, marginBottom: 14 },
  routeCopy: { flex: 1 },
  routeLabel: { color: colors.muted, fontSize: 10, letterSpacing: 0.8 },
  routeValue: { marginTop: 3, color: colors.ink, fontSize: 15, lineHeight: 20 },
  customerFare: { paddingTop: 12, borderTopWidth: 1, borderTopColor: "#ecece8", color: colors.ink, fontSize: 14, fontWeight: "600" },
  accept: { minHeight: 48, marginTop: 12, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: 13, backgroundColor: colors.navy },
  acceptText: { color: colors.white, fontSize: 15, fontWeight: "700" },
  orRow: { flexDirection: "row", alignItems: "center", gap: 9, marginTop: 16 },
  orLine: { flex: 1, height: 1, backgroundColor: "#e2e2de" },
  orText: { color: colors.muted, fontSize: 10, fontWeight: "600", letterSpacing: 0.6 },
  suggestions: { flexDirection: "row", gap: 8, marginTop: 14 },
  suggestion: { flex: 1, alignItems: "center", paddingVertical: 10, borderWidth: 1, borderColor: "#deded9", borderRadius: 11 },
  suggestionSelected: { borderColor: colors.navy, backgroundColor: "#eeeeff" },
  suggestionText: { color: colors.ink, fontSize: 13 },
  suggestionTextSelected: { color: colors.navy, fontWeight: "700" },
  input: { marginTop: 10, paddingHorizontal: 14, paddingVertical: 12, borderWidth: 1, borderColor: "#deded9", borderRadius: 12, color: colors.ink },
  submit: { minHeight: 48, marginTop: 12, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: 13, backgroundColor: colors.yellow },
  disabled: { opacity: 0.55 },
  submitText: { color: colors.ink, fontSize: 15, fontWeight: "600" },
  existingBid: { marginTop: 14, flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 13, borderRadius: 12, backgroundColor: "#eef8f2" },
  existingBidText: { color: colors.green, fontWeight: "600" },
  bidExpiry: { marginTop: 3, color: colors.muted, fontSize: 12 },
  withdraw: { color: "#b42318", fontSize: 13, fontWeight: "600" },
  notice: { marginTop: 10, color: colors.green, fontSize: 13 },
  error: { marginTop: 10, color: "#b42318", fontSize: 13 },
});

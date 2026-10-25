import { useCallback, useRef, useState } from "react";
import { useFocusEffect } from "expo-router";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useAuth } from "../../context/auth-context";
import { formatDate, getCarHireDashboard, money, respondToHireRequest, type HireRequest } from "../../lib/car-hire-api";
import { Ionicons } from "../../lib/icons";
import { colors } from "../theme";

export function HireRequestsScreen() {
  const { token, user } = useAuth();
  const [requests, setRequests] = useState<HireRequest[]>([]);
  const [offers, setOffers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [workingId, setWorkingId] = useState<string>();
  const [error, setError] = useState("");
  // The price each box was last filled in with automatically. The 4-second refresh only fills a box
  // again when the suggested price changes (e.g. the customer sends a new counter), and never while
  // the owner is editing it, so clearing the box to type a new price works.
  const prefilled = useRef<Record<string, string>>({});

  const load = useCallback(async (refresh = false, silent = false) => {
    if (!token || !user) return;
    if (refresh) setRefreshing(true);
    else if (!silent) setLoading(true);
    setError("");
    try {
      const dashboard = await getCarHireDashboard(token, user);
      setRequests(dashboard.hireRequests);
      // Suggest the customer's counter-bid when there is one, otherwise the last price sent.
      const changes = dashboard.hireRequests.flatMap((req) => {
        const suggested = req.offerStatus === "Pending Partner" && req.offeredPrice > 0
          ? String(req.offeredPrice)
          : String(req.counterPrice || req.estimatedPrice || "");
        const last = prefilled.current[req.id];
        if (last === suggested) return []; // nothing new: leave the box exactly as the owner left it
        prefilled.current[req.id] = suggested;
        return [{ id: req.id, suggested, last }];
      });
      if (changes.length) {
        setOffers((current) => {
          const next = { ...current };
          for (const { id, suggested, last } of changes) {
            const untouched = last === undefined
              ? !next[id] || next[id] === "0"
              : (next[id] || "") === (last === "0" ? "" : last);
            if (untouched) next[id] = suggested === "0" ? "" : suggested;
          }
          return next;
        });
      }
    } catch (reason) {
      if (!silent) {
        setError(reason instanceof Error ? reason.message : "Could not load hire requests.");
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token, user]);

  // Polling every 4 seconds so client counter bids appear live without manual reload
  useFocusEffect(
    useCallback(() => {
      void load();
      const timer = setInterval(() => {
        void load(false, true);
      }, 4000);
      return () => clearInterval(timer);
    }, [load])
  );

  async function respond(request: HireRequest, action: "accept" | "decline" | "counter", explicitAmount?: number) {
    if (!token || workingId) return;
    const amount = explicitAmount !== undefined
      ? explicitAmount
      : Number(offers[request.id]?.replace(/[^0-9]/g, "")) || 0;
    if (action !== "decline" && amount <= 0) return setError("Enter a valid hire price.");
    setWorkingId(request.id);
    setError("");
    try {
      await respondToHireRequest(token, request.id, action, amount);
      await load(false, false);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not update this request.");
    } finally {
      setWorkingId(undefined);
    }
  }

  return (
    <View style={local.page}>
      <ScrollView contentContainerStyle={local.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load(true)} />}>
        <Text style={local.title}>Hire requests</Text>
        <Text style={local.subtitle}>{requests.length} awaiting your response</Text>
        {error ? <Text style={local.error}>{error}</Text> : null}
        {loading ? <ActivityIndicator style={local.loader} color={colors.navy} size="large" /> : null}
        {!loading && !requests.length ? (
          <View style={local.empty}>
            <Ionicons name="car-outline" size={34} color={colors.muted} />
            <Text style={local.emptyTitle}>No new hire requests</Text>
            <Text style={local.emptyText}>Customer requests for your cars will appear here.</Text>
          </View>
        ) : null}
        {requests.map((request) => {
          const selected = Number(offers[request.id]?.replace(/[^0-9]/g, "")) || 0;
          const isClientCounter = request.offerStatus === "Pending Partner" && request.offeredPrice > 0;
          const isWaitingClient = request.offerStatus === "Pending Client";

          return (
            <View key={request.id} style={local.card}>
              <View style={local.customerRow}>
                <View style={local.avatar} />
                <View style={{ flex: 1 }}>
                  <Text style={local.customer}>{request.customer}</Text>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                    <Text style={local.car}>{request.title}</Text>
                    {request.durationUnit === "hour" && (
                      <View style={local.hourBadge}>
                        <Text style={local.hourBadgeText}>Hourly</Text>
                      </View>
                    )}
                  </View>
                </View>
              </View>

              {isClientCounter ? (
                <View style={local.counterBanner}>
                  <Ionicons name="chatbubbles" size={18} color="#0d599f" />
                  <View style={{ flex: 1 }}>
                    <Text style={local.counterBannerTitle}>Client Counter-Bid Received</Text>
                    <Text style={local.counterBannerText}>Client offered {money(request.offeredPrice)}</Text>
                  </View>
                </View>
              ) : isWaitingClient ? (
                <View style={local.waitingBanner}>
                  <Ionicons name="time-outline" size={18} color="#92400e" />
                  <View style={{ flex: 1 }}>
                    <Text style={local.waitingBannerTitle}>Waiting for Client Response</Text>
                    <Text style={local.waitingBannerText}>
                      You offered {money(request.counterPrice || Number(offers[request.id]) || 0)}
                    </Text>
                  </View>
                </View>
              ) : (
                <View style={local.newBanner}>
                  <Ionicons name="sparkles-outline" size={18} color="#065f46" />
                  <View style={{ flex: 1 }}>
                    <Text style={local.newBannerTitle}>New Hire Request</Text>
                    <Text style={local.newBannerText}>Set your price for this trip</Text>
                  </View>
                </View>
              )}

              <Route icon="locate-outline" label="PICKUP" value={request.pickup} />
              {request.stops.map((stop, stopIndex) => (
                <Route key={`${stopIndex}-${stop}`} icon="ellipse-outline" label={`STOP ${stopIndex + 1}`} value={stop} />
              ))}
              <Route icon="location-outline" label="DROP-OFF" value={request.destination} />
              {request.stops.length ? (
                <Text style={local.stopsNote}>
                  The customer added {request.stops.length} stop{request.stops.length > 1 ? "s" : ""}. Include them in your price.
                </Text>
              ) : null}
              <View style={local.details}>
                {request.durationUnit === "hour" ? (
                  <>
                    <Info label="Date" value={formatDate(request.checkIn)} />
                    <Info label="Duration" value={`${request.durationValue ?? 1} hr${(request.durationValue ?? 1) > 1 ? "s" : ""}`} />
                    <Info label="Passengers" value={String(request.guests)} />
                  </>
                ) : (
                  <>
                    <Info label="Pickup" value={formatDate(request.checkIn)} />
                    <Info label="Return" value={formatDate(request.checkOut)} />
                    <Info label="Passengers" value={String(request.guests)} />
                  </>
                )}
              </View>

              {/* One-tap Accept Counter Bid */}
              {isClientCounter ? (
                <Pressable
                  disabled={Boolean(workingId)}
                  onPress={() => void respond(request, "accept", request.offeredPrice)}
                  style={local.acceptCounterBtn}
                >
                  {workingId === request.id ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={local.acceptCounterBtnText}>
                      ✓ Accept Client Counter ({money(request.offeredPrice)})
                    </Text>
                  )}
                </Pressable>
              ) : null}

              <Text style={local.priceLabel}>
                {isClientCounter ? "Or send a new counter-price" : isWaitingClient ? "Update your offer" : "Your price"}
              </Text>
              <TextInput
                placeholderTextColor={colors.placeholder}
                value={offers[request.id] || ""}
                onChangeText={(value) => setOffers((current) => ({ ...current, [request.id]: value.replace(/[^0-9]/g, "") }))}
                keyboardType="numeric"
                placeholder={isClientCounter ? `e.g. ${request.offeredPrice + 5000}` : "Enter amount"}
                style={local.input}
              />
              {selected > 0 ? (
                <Text style={local.net}>After 11% commission, you receive {money(Math.round(selected * 0.89))}.</Text>
              ) : null}

              <View style={local.actions}>
                <Pressable disabled={Boolean(workingId)} onPress={() => void respond(request, "decline")} style={local.secondary}>
                  <Text style={local.secondaryText}>Decline</Text>
                </Pressable>
                <Pressable
                  disabled={Boolean(workingId)}
                  onPress={() => void respond(request, "counter")}
                  style={local.primary}
                >
                  {workingId === request.id ? (
                    <ActivityIndicator color={colors.ink} />
                  ) : (
                    <Text style={local.primaryText}>
                      {isClientCounter || isWaitingClient ? "Send Counter" : "Send Price"}
                    </Text>
                  )}
                </Pressable>
              </View>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

function Route({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <View style={local.route}>
      <Ionicons name={icon} size={20} color={colors.muted} />
      <View style={{ flex: 1 }}>
        <Text style={local.routeLabel}>{label}</Text>
        <Text style={local.routeValue}>{value}</Text>
      </View>
    </View>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <View style={local.info}>
      <Text style={local.infoLabel}>{label}</Text>
      <Text style={local.infoValue}>{value}</Text>
    </View>
  );
}

const local = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#f7f7f5" },
  content: { padding: 22, paddingBottom: 40 },
  title: { color: colors.ink, fontSize: 28, fontWeight: "700" },
  subtitle: { marginTop: 5, color: colors.muted },
  error: { marginTop: 14, padding: 12, color: "#b42318", backgroundColor: "#fff1f0", borderRadius: 12 },
  loader: { marginTop: 48 },
  empty: { alignItems: "center", marginTop: 35, padding: 32, backgroundColor: "#fff", borderRadius: 20 },
  emptyTitle: { marginTop: 12, color: colors.ink, fontSize: 18, fontWeight: "700" },
  emptyText: { marginTop: 6, color: colors.muted, textAlign: "center" },
  card: { marginTop: 18, padding: 18, borderRadius: 20, backgroundColor: "#fff" },
  customerRow: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 14 },
  avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: "#dfe1e8" },
  customer: { color: colors.ink, fontSize: 17, fontWeight: "700" },
  car: { marginTop: 2, color: colors.muted },
  counterBanner: { flexDirection: "row", alignItems: "center", gap: 10, padding: 12, backgroundColor: "#e0f2fe", borderRadius: 12, marginBottom: 14 },
  counterBannerTitle: { color: "#0369a1", fontWeight: "700", fontSize: 13 },
  counterBannerText: { color: "#0c4a6e", fontWeight: "600", fontSize: 14, marginTop: 2 },
  waitingBanner: { flexDirection: "row", alignItems: "center", gap: 10, padding: 12, backgroundColor: "#fef3c7", borderRadius: 12, marginBottom: 14 },
  waitingBannerTitle: { color: "#92400e", fontWeight: "700", fontSize: 13 },
  waitingBannerText: { color: "#78350f", fontWeight: "600", fontSize: 14, marginTop: 2 },
  newBanner: { flexDirection: "row", alignItems: "center", gap: 10, padding: 12, backgroundColor: "#ecfdf5", borderRadius: 12, marginBottom: 14 },
  newBannerTitle: { color: "#065f46", fontWeight: "700", fontSize: 13 },
  newBannerText: { color: "#047857", fontSize: 13, marginTop: 2 },
  route: { flexDirection: "row", alignItems: "flex-start", gap: 11, marginBottom: 13 },
  routeLabel: { color: colors.muted, fontSize: 10, letterSpacing: 0.7 },
  routeValue: { marginTop: 3, color: colors.ink, lineHeight: 20 },
  stopsNote: { marginTop: -4, marginBottom: 12, marginLeft: 31, color: "#92400e", fontSize: 12, lineHeight: 17 },
  details: { flexDirection: "row", gap: 8, marginTop: 5 },
  info: { flex: 1, padding: 10, borderRadius: 10, backgroundColor: "#f7f7f5" },
  infoLabel: { color: colors.muted, fontSize: 10 },
  infoValue: { marginTop: 4, color: colors.ink, fontSize: 12, fontWeight: "600" },
  acceptCounterBtn: { marginTop: 14, minHeight: 46, borderRadius: 12, backgroundColor: "#16a34a", alignItems: "center", justifyContent: "center", paddingHorizontal: 16 },
  acceptCounterBtnText: { color: "#fff", fontWeight: "700", fontSize: 15 },
  priceLabel: { marginTop: 16, color: colors.ink, fontWeight: "600" },
  input: { marginTop: 8, padding: 13, borderWidth: 1, borderColor: "#d8d8d2", borderRadius: 12, color: colors.ink, fontSize: 17 },
  net: { marginTop: 8, color: colors.muted, fontSize: 12 },
  actions: { flexDirection: "row", gap: 12, marginTop: 18 },
  primary: { flex: 1, minHeight: 48, alignItems: "center", justifyContent: "center", borderRadius: 12, backgroundColor: colors.yellow },
  primaryText: { color: colors.ink, fontWeight: "700" },
  secondary: { flex: 1, minHeight: 48, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "#d8d8d2", borderRadius: 12 },
  secondaryText: { color: "#b42318", fontWeight: "600" },
  hourBadge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6, backgroundColor: "#fef3c7" },
  hourBadgeText: { color: "#92400e", fontSize: 11, fontWeight: "700" },
});

import { useCallback, useState } from "react";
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

  const load = useCallback(async (refresh = false) => {
    if (!token || !user) return;
    if (refresh) setRefreshing(true); else setLoading(true);
    setError("");
    try {
      const dashboard = await getCarHireDashboard(token, user);
      setRequests(dashboard.hireRequests);
      setOffers((current) => Object.fromEntries(dashboard.hireRequests.map((request) => [request.id, current[request.id] || String(request.estimatedPrice || "")])));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load hire requests.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token, user]);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  async function respond(request: HireRequest, action: "accept" | "decline" | "counter") {
    if (!token || workingId) return;
    const amount = Number(offers[request.id]?.replace(/[^0-9]/g, "")) || 0;
    if (action !== "decline" && amount <= 0) return setError("Enter a valid hire price.");
    setWorkingId(request.id);
    setError("");
    try {
      await respondToHireRequest(token, request.id, action, amount);
      await load();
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
          <View style={local.empty}><Ionicons name="car-outline" size={34} color={colors.muted} /><Text style={local.emptyTitle}>No new hire requests</Text><Text style={local.emptyText}>Customer requests for your cars will appear here.</Text></View>
        ) : null}
        {requests.map((request) => {
          const selected = Number(offers[request.id]?.replace(/[^0-9]/g, "")) || 0;
          // Car hire is priced by bidding: customers send the trip without a price, so the owner names one.
          const isOriginal = request.estimatedPrice > 0 && selected === request.estimatedPrice;
          return <View key={request.id} style={local.card}>
            <View style={local.customerRow}><View style={local.avatar} /><View style={{ flex: 1 }}><Text style={local.customer}>{request.customer}</Text><Text style={local.car}>{request.title}</Text></View></View>
            <Route icon="locate-outline" label="PICKUP" value={request.pickup} />
            <Route icon="location-outline" label="DROP-OFF" value={request.destination} />
            <View style={local.details}><Info label="Pickup" value={formatDate(request.checkIn)} /><Info label="Return" value={formatDate(request.checkOut)} /><Info label="Passengers" value={String(request.guests)} /></View>
            {request.estimatedPrice > 0 ? <Text style={local.estimate}>Customer price: {money(request.estimatedPrice)}</Text> : null}
            <Text style={local.priceLabel}>Your price</Text>
            <TextInput
          placeholderTextColor={colors.placeholder} value={offers[request.id] || ""} onChangeText={(value) => setOffers((current) => ({ ...current, [request.id]: value.replace(/[^0-9]/g, "") }))} keyboardType="numeric" placeholder="Enter amount" style={local.input} />
            {selected > 0 ? <Text style={local.net}>After 11% commission, you receive {money(Math.round(selected * 0.89))}.</Text> : null}
            <View style={local.actions}>
              <Pressable disabled={Boolean(workingId)} onPress={() => void respond(request, "decline")} style={local.secondary}><Text style={local.secondaryText}>Decline</Text></Pressable>
              <Pressable disabled={Boolean(workingId)} onPress={() => void respond(request, isOriginal ? "accept" : "counter")} style={local.primary}>{workingId === request.id ? <ActivityIndicator color={colors.ink} /> : <Text style={local.primaryText}>{isOriginal ? "Accept" : request.estimatedPrice > 0 ? "Send counter" : "Send price"}</Text>}</Pressable>
            </View>
          </View>;
        })}
      </ScrollView>
    </View>
  );
}

function Route({ icon, label, value }: { icon: string; label: string; value: string }) { return <View style={local.route}><Ionicons name={icon} size={20} color={colors.muted} /><View style={{ flex: 1 }}><Text style={local.routeLabel}>{label}</Text><Text style={local.routeValue}>{value}</Text></View></View>; }
function Info({ label, value }: { label: string; value: string }) { return <View style={local.info}><Text style={local.infoLabel}>{label}</Text><Text style={local.infoValue}>{value}</Text></View>; }

const local = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#f7f7f5" }, content: { padding: 22, paddingBottom: 40 }, title: { color: colors.ink, fontSize: 28, fontWeight: "700" }, subtitle: { marginTop: 5, color: colors.muted },
  error: { marginTop: 14, padding: 12, color: "#b42318", backgroundColor: "#fff1f0", borderRadius: 12 }, loader: { marginTop: 48 },
  empty: { alignItems: "center", marginTop: 35, padding: 32, backgroundColor: "#fff", borderRadius: 20 }, emptyTitle: { marginTop: 12, color: colors.ink, fontSize: 18, fontWeight: "700" }, emptyText: { marginTop: 6, color: colors.muted, textAlign: "center" },
  card: { marginTop: 18, padding: 18, borderRadius: 20, backgroundColor: "#fff" }, customerRow: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 18 }, avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: "#dfe1e8" }, customer: { color: colors.ink, fontSize: 17, fontWeight: "700" }, car: { marginTop: 2, color: colors.muted },
  route: { flexDirection: "row", alignItems: "flex-start", gap: 11, marginBottom: 13 }, routeLabel: { color: colors.muted, fontSize: 10, letterSpacing: 0.7 }, routeValue: { marginTop: 3, color: colors.ink, lineHeight: 20 },
  details: { flexDirection: "row", gap: 8, marginTop: 5 }, info: { flex: 1, padding: 10, borderRadius: 10, backgroundColor: "#f7f7f5" }, infoLabel: { color: colors.muted, fontSize: 10 }, infoValue: { marginTop: 4, color: colors.ink, fontSize: 12, fontWeight: "600" },
  estimate: { marginTop: 16, color: colors.navy, fontWeight: "700" }, priceLabel: { marginTop: 18, color: colors.ink, fontWeight: "600" }, input: { marginTop: 8, padding: 13, borderWidth: 1, borderColor: "#d8d8d2", borderRadius: 12, color: colors.ink, fontSize: 17 }, net: { marginTop: 8, color: colors.muted, fontSize: 12 },
  actions: { flexDirection: "row", gap: 12, marginTop: 18 }, primary: { flex: 1, minHeight: 48, alignItems: "center", justifyContent: "center", borderRadius: 12, backgroundColor: colors.yellow }, primaryText: { color: colors.ink, fontWeight: "700" }, secondary: { flex: 1, minHeight: 48, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "#d8d8d2", borderRadius: 12 }, secondaryText: { color: "#b42318", fontWeight: "600" },
});

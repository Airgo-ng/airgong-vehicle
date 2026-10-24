import { useCallback, useMemo, useState } from "react";
import { useFocusEffect } from "expo-router";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useAuth } from "../../context/auth-context";
import { formatDate, getCarHireDashboard, hireStops, money, type HireBooking } from "../../lib/car-hire-api";
import { Ionicons } from "../../lib/icons";
import { colors } from "../theme";

const paidStatuses = ["Paid", "Paid Out", "Completed & Disbursed", "Approved for Disbursement"];
const heldStatuses = ["Paid - Escrow Secured", "Confirmed", "Completed", "Completed & Awaiting Disbursement"];
const closedStatuses = ["Cancelled", "Rejected", "Archived"];
const amount = (booking: HireBooking) => Number(booking.netPayout ?? String(booking.totalPrice).replace(/[^0-9.-]/g, "")) || 0;
const naira = (value: unknown) => Number(String(value ?? 0).replace(/[^0-9.-]/g, "")) || 0;

export function EarningsScreen() {
  const { token, user } = useAuth();
  const [bookings, setBookings] = useState<HireBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const load = useCallback(async (refresh = false) => {
    if (!token || !user) return;
    if (refresh) setRefreshing(true); else setLoading(true);
    setError("");
    try { setBookings((await getCarHireDashboard(token, user)).bookings); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Could not load earnings."); }
    finally { setLoading(false); setRefreshing(false); }
  }, [token, user]);
  useFocusEffect(useCallback(() => { void load(); }, [load]));

  const summary = useMemo(() => {
    const held = bookings.filter((item) => heldStatuses.includes(item.status));
    const paid = bookings.filter((item) => paidStatuses.includes(item.status));
    const month = new Date().getMonth();
    const year = new Date().getFullYear();
    const paidThisMonth = paid.filter((item) => { const date = new Date(item.updatedAt || item.createdAt); return date.getMonth() === month && date.getFullYear() === year; });
    return { held: held.reduce((total, item) => total + amount(item), 0), paid: paidThisMonth.reduce((total, item) => total + amount(item), 0), count: paidThisMonth.length };
  }, [bookings]);

  return <View style={local.page}><ScrollView contentContainerStyle={local.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load(true)} />}>
    <Text style={local.title}>Earnings</Text>
    {error ? <Text style={local.error}>{error}</Text> : null}
    {loading ? <ActivityIndicator style={{ marginTop: 50 }} color={colors.navy} size="large" /> : <>
      <View style={local.escrow}><Text style={local.escrowLabel}>Held in escrow</Text><Text style={local.escrowValue}>{money(summary.held)}</Text><View style={local.secure}><Ionicons name="shield-checkmark-outline" size={18} color="#d9d7ff" /><Text style={local.secureText}>Based on your current backend bookings</Text></View></View>
      <View style={local.stats}><Stat value={money(summary.paid)} label="Paid this month" /><Stat value={String(summary.count)} label="Hires paid out" /></View>
      <Text style={local.section}>Payout history</Text>
      <Text style={local.hint}>Tap a hire to see its route, dates and payout.</Text>
      <View style={local.history}>{bookings.length ? bookings.map((booking, index) => <HistoryItem key={booking._id} booking={booking} last={index === bookings.length - 1} />) : <Text style={local.empty}>No hire earnings yet.</Text>}</View>
    </>}
  </ScrollView></View>;
}
/** One hire in the history. Tapping it opens the full details: route with stops, dates, trip type and money. */
function HistoryItem({ booking, last }: { booking: HireBooking; last: boolean }) {
  const [open, setOpen] = useState(false);
  const stops = hireStops(booking);
  const hourly = booking.durationUnit === "hour";
  const length = booking.durationValue || 1;
  const price = naira(booking.totalPrice);
  const statusStyle = heldStatuses.includes(booking.status) ? local.held
    : paidStatuses.includes(booking.status) ? null
    : closedStatuses.includes(booking.status) ? local.closed
    : local.open;
  return (
    <View style={[!last && local.divider]}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityHint="Shows the details of this hire"
        onPress={() => setOpen((value) => !value)} style={({ pressed }) => [local.row, pressed && { opacity: 0.7 }]}>
        <View style={{ flex: 1 }}>
          <Text style={local.name}>{booking.clientName || "Airgo customer"} · {booking.itemName}</Text>
          <Text style={local.date}>{formatDate(booking.checkIn)}{stops.length ? ` · ${stops.length} stop${stops.length > 1 ? "s" : ""}` : ""}</Text>
        </View>
        <View style={{ alignItems: "flex-end" }}>
          <Text style={local.amount}>{money(amount(booking))}</Text>
          <Text style={[local.status, statusStyle]}>{booking.status}</Text>
        </View>
        <View style={open ? local.chevronOpen : undefined}><Ionicons name="chevron-down" size={18} color={colors.muted} /></View>
      </Pressable>
      {open ? (
        <View style={local.details}>
          <Text style={local.detailsHeading}>Route</Text>
          <Place icon="locate-outline" label="Pickup" value={booking.pickupAddress || booking.deliveryAddress || "Not provided"} />
          {stops.map((stop, stopIndex) => <Place key={`${stopIndex}-${stop}`} icon="ellipse-outline" label={`Stop ${stopIndex + 1}`} value={stop} />)}
          <Place icon="location-outline" label="Destination" value={booking.destinationAddress || "Not provided"} />

          <Text style={local.detailsHeading}>Trip</Text>
          {hourly ? <>
            <Line label="Date" value={formatDate(booking.checkIn)} />
            <Line label="Duration" value={`${length} hour${length > 1 ? "s" : ""}`} />
          </> : <>
            <Line label="Pickup date" value={formatDate(booking.checkIn)} />
            <Line label="Return date" value={formatDate(booking.checkOut)} />
            <Line label="Duration" value={`${length} day${length > 1 ? "s" : ""}`} />
          </>}
          <Line label="Passengers" value={String(booking.guests || 1)} />
          {booking.travelScope ? <Line label="Travel" value={booking.travelScope} /> : null}
          {booking.rentalType ? <Line label="Type" value={booking.rentalType} /> : null}

          <Text style={local.detailsHeading}>Money</Text>
          {price > 0 ? <>
            <Line label="Hire price" value={money(price)} />
            <Line label="Airgo commission" value={money(naira(booking.commissionAmount))} />
            <Line label="You receive" value={money(naira(booking.netPayout))} strong />
          </> : <Line label="Price" value="Not agreed yet" />}
          <Line label="Status" value={booking.status} />
          <Line label="Booking ref" value={booking._id.slice(-8).toUpperCase()} />
        </View>
      ) : null}
    </View>
  );
}

function Place({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <View style={local.place}>
      <Ionicons name={icon} size={16} color={colors.muted} />
      <View style={{ flex: 1 }}><Text style={local.lineLabel}>{label}</Text><Text style={local.placeValue}>{value}</Text></View>
    </View>
  );
}

function Line({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return <View style={local.line}><Text style={local.lineLabel}>{label}</Text><Text style={[local.lineValue, strong && local.lineStrong]}>{value}</Text></View>;
}

function Stat({ value, label }: { value: string; label: string }) { return <View style={local.stat}><Text style={local.statValue}>{value}</Text><Text style={local.statLabel}>{label}</Text></View>; }
const local = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#f7f7f5" }, content: { padding: 22, paddingBottom: 40 }, title: { color: colors.ink, fontSize: 28, fontWeight: "700" }, error: { marginTop: 14, color: "#b42318" },
  escrow: { marginTop: 24, padding: 24, borderRadius: 22, backgroundColor: colors.navy }, escrowLabel: { color: "#d9d7ff" }, escrowValue: { marginTop: 9, color: "#fff", fontSize: 34, fontWeight: "700" }, secure: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 16 }, secureText: { color: "#d9d7ff", fontSize: 12 },
  stats: { flexDirection: "row", gap: 12, marginTop: 14 }, stat: { flex: 1, padding: 18, borderRadius: 16, backgroundColor: "#fff" }, statValue: { color: colors.ink, fontSize: 18, fontWeight: "700" }, statLabel: { marginTop: 6, color: colors.muted, fontSize: 12 },
  section: { marginTop: 28, marginBottom: 12, color: colors.ink, fontSize: 19, fontWeight: "700" }, history: { paddingHorizontal: 16, borderRadius: 18, backgroundColor: "#fff" }, row: { flexDirection: "row", alignItems: "center", paddingVertical: 16, gap: 10 }, divider: { borderBottomWidth: 1, borderBottomColor: "#ecece8" }, name: { color: colors.ink, fontWeight: "600" }, date: { marginTop: 4, color: colors.muted, fontSize: 12 }, amount: { color: colors.ink, fontWeight: "700" }, status: { marginTop: 4, color: colors.green, fontSize: 11, maxWidth: 120 }, held: { color: "#b47700" }, closed: { color: "#b42318" }, open: { color: colors.navy }, empty: { padding: 24, color: colors.muted, textAlign: "center" },
  hint: { marginTop: -6, marginBottom: 10, color: colors.muted, fontSize: 12 },
  chevronOpen: { transform: [{ rotate: "180deg" }] },
  details: { paddingBottom: 16, paddingLeft: 2 },
  detailsHeading: { marginTop: 10, marginBottom: 6, color: colors.ink, fontSize: 13, fontWeight: "700" },
  place: { flexDirection: "row", alignItems: "flex-start", gap: 9, marginBottom: 8 },
  placeValue: { marginTop: 2, color: colors.ink, lineHeight: 19 },
  line: { flexDirection: "row", justifyContent: "space-between", gap: 12, paddingVertical: 4 },
  lineLabel: { color: colors.muted, fontSize: 12 },
  lineValue: { flexShrink: 1, color: colors.ink, fontSize: 13, textAlign: "right" },
  lineStrong: { fontWeight: "700" },
});

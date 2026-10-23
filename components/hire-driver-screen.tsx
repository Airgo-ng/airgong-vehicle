import { useCallback, useEffect, useState } from "react";
import { useFocusEffect } from "expo-router";
import {
  ActivityIndicator,
  Image,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useAuth } from "../context/auth-context";
import { DriverAvatar } from "./driver-avatar";
import { driverApi, type HireJob, type HireSchedule } from "../lib/driver-api";
import { Ionicons } from "../lib/icons";
import { mediaUrl } from "../lib/media-url";
import { colors, responsive, styles } from "./theme";

// Home for drivers of car-hire cars. Car hire is paid by the customer into Airgo escrow and released
// to the car owner, like a hotel stay, so this driver has no wallet, no request distance and no
// online switch: they see the hires booked on the car they drive and who to call.

const ACTIVE_STATUSES = ["Trip Start Pending", "Trip Started", "Trip End Pending"];
const UNPAID_STATUSES = ["Accepted"];

function formatWhen(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}

function durationLabel(job: HireJob) {
  const unit = job.durationUnit === "hour" ? "hour" : "day";
  return `${job.durationValue} ${unit}${job.durationValue === 1 ? "" : "s"}`;
}

function statusLabel(job: HireJob) {
  if (ACTIVE_STATUSES.includes(job.status)) return "On hire now";
  if (UNPAID_STATUSES.includes(job.status)) return "Waiting for payment";
  if (job.status === "Cancelled") return "Cancelled";
  if (/Completed|Disbursed|Paid Out|Trip Ended/.test(job.status)) return "Completed";
  return "Booked";
}

function call(phone: string) {
  if (phone) void Linking.openURL(`tel:${phone}`);
}

function openMap(address: string) {
  if (address) void Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`);
}

function HireCard({ job, past }: { job: HireJob; past: boolean }) {
  const label = statusLabel(job);
  const route = [job.pickupAddress, ...job.stops, job.destinationAddress].filter(Boolean);
  return (
    <View style={local.card}>
      <View style={local.cardTop}>
        <View style={local.when}>
          <Ionicons name="calendar-outline" size={16} color={colors.navy} />
          <Text style={local.whenText}>{formatWhen(job.startsAt)}</Text>
        </View>
        <Text style={[local.pill, label === "On hire now" && local.pillLive, label === "Waiting for payment" && local.pillWaiting, label === "Cancelled" && local.pillCancelled]}>{label}</Text>
      </View>
      <Text style={local.customer}>{job.customerName}</Text>
      <View style={local.route}>
        {route.map((place, index) => (
          <View key={`${place}-${index}`} style={local.routeRow}>
            <View style={[local.routeDot, index === 0 && local.routeStart, index === route.length - 1 && index > 0 && local.routeEnd]} />
            <Text style={local.routeText} numberOfLines={2}>{place}</Text>
          </View>
        ))}
      </View>
      <View style={local.facts}>
        <Text style={local.fact}>{durationLabel(job)}</Text>
        <Text style={local.fact}>{job.passengers} {job.passengers === 1 ? "passenger" : "passengers"}</Text>
        {job.outOfState ? <Text style={local.fact}>Out of state</Text> : null}
      </View>
      {!past ? (
        <View style={local.actions}>
          {job.customerPhone ? (
            <Pressable accessibilityRole="button" onPress={() => call(job.customerPhone)} style={local.primary}>
              <Ionicons name="call-outline" size={17} color={colors.ink} />
              <Text style={local.primaryText}>Call customer</Text>
            </Pressable>
          ) : null}
          {job.pickupAddress ? (
            <Pressable accessibilityRole="button" onPress={() => openMap(job.pickupAddress)} style={local.secondary}>
              <Ionicons name="navigate-outline" size={17} color={colors.navy} />
              <Text style={local.secondaryText}>Pickup on map</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

export function HireDriverScreen() {
  const { token, user } = useAuth();
  const [schedule, setSchedule] = useState<HireSchedule | null>(null);
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [driverPhoto, setDriverPhoto] = useState("");

  // The driver's own photo for the header (initials until it loads, or if they have none).
  useEffect(() => {
    if (!token) return;
    driverApi.profile(token).then(({ driver }) => setDriverPhoto(driver.profileImageUrl || "")).catch(() => undefined);
  }, [token]);

  const load = useCallback(async (refresh = false) => {
    if (!token) return;
    if (refresh) setRefreshing(true);
    setError("");
    try {
      setSchedule(await driverApi.hires(token));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load your hires.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);
  useFocusEffect(useCallback(() => { void load(); }, [load]));

  const displayName = user?.name || "Driver";
  const car = schedule?.car;
  const jobs = tab === "upcoming" ? schedule?.upcoming ?? [] : schedule?.past ?? [];
  const photo = mediaUrl(car?.photo);

  return (
    <View style={styles.page}>
      <ScrollView contentContainerStyle={{ paddingBottom: 28 }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load(true)} />}>
        <View style={[styles.header, { paddingHorizontal: responsive.horizontal }]}>
          <View style={styles.headerRow}>
            <Text style={styles.logo}>Airgo<Text style={styles.logoAccent}>.ng</Text></Text>
            <Text style={local.badge}>CAR HIRE DRIVER</Text>
          </View>
          <View style={styles.profileRow}>
            <DriverAvatar name={displayName} photo={driverPhoto} style={[styles.avatar, local.avatar]} textStyle={local.initials} />
            <View style={styles.profileCopy}>
              <Text style={styles.name}>{displayName}</Text>
              <Text numberOfLines={1} style={styles.vehicle}>{car ? [car.name, car.type, car.plate].filter(Boolean).join(" · ") : "Loading your car…"}</Text>
            </View>
          </View>
        </View>

        <View style={[styles.content, { paddingHorizontal: responsive.horizontal }]}>
          {error ? <View style={local.error}><Ionicons name="alert-circle-outline" size={18} color="#b42318" /><Text style={local.errorText}>{error}</Text></View> : null}

          {car ? (
            <View style={local.carCard}>
              {photo ? <Image source={{ uri: photo }} style={local.carPhoto} /> : <View style={[local.carPhoto, local.carPhotoEmpty]}><Ionicons name="car-outline" size={28} color={colors.muted} /></View>}
              <View style={local.carCopy}>
                <Text style={local.carName}>{car.name}</Text>
                <Text style={local.carMeta}>{[car.type, car.plate, car.location].filter(Boolean).join(" · ")}</Text>
                {!car.approved ? <Text style={local.carPending}>Airgo is still checking this car. Hires start once it is approved.</Text> : null}
              </View>
            </View>
          ) : null}

          {schedule?.owner ? (
            <View style={local.owner}>
              <View style={{ flex: 1 }}>
                <Text style={local.ownerLabel}>CAR OWNER</Text>
                <Text style={local.ownerName}>{schedule.owner.name}</Text>
              </View>
              {schedule.owner.phone ? (
                <Pressable accessibilityRole="button" accessibilityLabel="Call the car owner" onPress={() => call(schedule.owner.phone)} style={local.ownerCall}>
                  <Ionicons name="call-outline" size={18} color={colors.navy} />
                </Pressable>
              ) : null}
            </View>
          ) : null}

          <View style={local.note}>
            <Ionicons name="shield-checkmark-outline" size={18} color={colors.navy} />
            <Text style={local.noteText}>Customers pay for car hire through Airgo escrow, and the car owner is paid from it. You don't need a wallet, and you won't get ride requests.</Text>
          </View>

          <View style={local.tabs}>
            {(["upcoming", "past"] as const).map((value) => (
              <Pressable key={value} accessibilityRole="tab" accessibilityState={{ selected: tab === value }} onPress={() => setTab(value)} style={[local.tab, tab === value && local.tabActive]}>
                <Text style={[local.tabText, tab === value && local.tabTextActive]}>
                  {value === "upcoming" ? `Upcoming${schedule ? ` (${schedule.upcoming.length})` : ""}` : "Past hires"}
                </Text>
              </Pressable>
            ))}
          </View>

          {loading ? <ActivityIndicator style={{ marginTop: 30 }} color={colors.navy} size="large" /> : jobs.length ? (
            jobs.map((job) => <HireCard key={job.id} job={job} past={tab === "past"} />)
          ) : (
            <View style={local.empty}>
              <Ionicons name="calendar-outline" size={26} color={colors.muted} />
              <Text style={local.emptyText}>
                {tab === "upcoming"
                  ? `No hires booked yet. When a customer books ${car?.name || "your car"}, the trip shows here.`
                  : "Finished and cancelled hires show here."}
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const local = StyleSheet.create({
  badge: { color: colors.navy, fontSize: 11, fontWeight: "700", letterSpacing: 0.6 },
  avatar: { alignItems: "center", justifyContent: "center", backgroundColor: colors.navy },
  initials: { color: colors.white, fontWeight: "700" },
  error: { flexDirection: "row", gap: 8, padding: 12, borderRadius: 12, backgroundColor: "#fdecea" },
  errorText: { flex: 1, color: "#b42318" },
  carCard: { flexDirection: "row", gap: 14, padding: 12, borderRadius: 16, backgroundColor: colors.white },
  carPhoto: { width: 96, height: 72, borderRadius: 12, backgroundColor: "#ecece8" },
  carPhotoEmpty: { alignItems: "center", justifyContent: "center" },
  carCopy: { flex: 1, justifyContent: "center" },
  carName: { color: colors.ink, fontSize: 17, fontWeight: "700" },
  carMeta: { marginTop: 4, color: colors.muted, fontSize: 13 },
  carPending: { marginTop: 6, color: "#b47700", fontSize: 12 },
  owner: { flexDirection: "row", alignItems: "center", padding: 14, borderRadius: 16, backgroundColor: colors.white },
  ownerLabel: { color: colors.muted, fontSize: 11, letterSpacing: 0.5 },
  ownerName: { marginTop: 3, color: colors.ink, fontSize: 16, fontWeight: "600" },
  ownerCall: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: colors.paleBlue },
  note: { flexDirection: "row", gap: 10, padding: 14, borderRadius: 14, backgroundColor: colors.paleBlue },
  noteText: { flex: 1, color: colors.ink, fontSize: 13, lineHeight: 19 },
  tabs: { flexDirection: "row", gap: 8, marginTop: 4 },
  tab: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 999, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white },
  tabActive: { borderColor: colors.navy, backgroundColor: colors.paleBlue },
  tabText: { color: colors.ink, fontSize: 14 },
  tabTextActive: { color: colors.navy, fontWeight: "600" },
  card: { padding: 16, borderRadius: 16, backgroundColor: colors.white },
  cardTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  when: { flexDirection: "row", alignItems: "center", gap: 6, flexShrink: 1 },
  whenText: { color: colors.navy, fontSize: 13, fontWeight: "600" },
  pill: { overflow: "hidden", paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999, backgroundColor: colors.mint, color: colors.green, fontSize: 11, fontWeight: "600" },
  pillLive: { backgroundColor: colors.paleBlue, color: colors.navy },
  pillWaiting: { backgroundColor: colors.timer, color: "#b47700" },
  pillCancelled: { backgroundColor: "#fdecea", color: "#b42318" },
  customer: { marginTop: 10, color: colors.ink, fontSize: 17, fontWeight: "700" },
  route: { marginTop: 10, gap: 8 },
  routeRow: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  routeDot: { width: 9, height: 9, marginTop: 5, borderRadius: 5, backgroundColor: colors.line },
  routeStart: { backgroundColor: colors.green },
  routeEnd: { backgroundColor: colors.yellow },
  routeText: { flex: 1, color: colors.ink, fontSize: 14 },
  facts: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 12 },
  fact: { overflow: "hidden", paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8, backgroundColor: colors.background, color: colors.muted, fontSize: 12 },
  actions: { flexDirection: "row", gap: 10, marginTop: 14 },
  primary: { flex: 1, flexDirection: "row", gap: 6, alignItems: "center", justifyContent: "center", height: 44, borderRadius: 10, backgroundColor: colors.yellow },
  primaryText: { color: colors.ink, fontWeight: "600" },
  secondary: { flex: 1, flexDirection: "row", gap: 6, alignItems: "center", justifyContent: "center", height: 44, borderRadius: 10, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white },
  secondaryText: { color: colors.navy, fontWeight: "600" },
  empty: { alignItems: "center", gap: 10, padding: 28, borderRadius: 16, backgroundColor: colors.white },
  emptyText: { color: colors.muted, textAlign: "center", lineHeight: 20 },
});

export default HireDriverScreen;

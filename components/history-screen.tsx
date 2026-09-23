import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useAuth } from "../context/auth-context";
import {
  driverApi,
  type ApiPage,
  type DriverTrip,
  type EarningsSummary,
} from "../lib/driver-api";
import { Ionicons } from "../lib/icons";
import { colors, styles } from "./theme";

const periods = [
  { label: "This week", value: "week" },
  { label: "This month", value: "month" },
  { label: "All time", value: "all" },
] as const;
type Period = (typeof periods)[number]["value"];

function money(value: number | string | undefined) {
  const amount = Number(String(value ?? 0).replace(/[^0-9.-]/g, "")) || 0;
  return `₦${Math.round(amount).toLocaleString()}`;
}

function tripDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : date.toLocaleString(undefined, {
        day: "numeric",
        month: "short",
        hour: "numeric",
        minute: "2-digit",
      });
}

export function HistoryScreen() {
  const router = useRouter();
  const { token } = useAuth();
  const [period, setPeriod] = useState<Period>("week");
  const [trips, setTrips] = useState<DriverTrip[]>([]);
  const [earnings, setEarnings] = useState<EarningsSummary | null>(null);
  const [rating, setRating] = useState<number | null>(null);
  const [page, setPage] = useState<ApiPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async (selected: Period, refresh = false) => {
    if (!token) return;
    if (refresh) setRefreshing(true);
    else setLoading(true);
    setError("");
    try {
      const [history, summary, profile] = await Promise.all([
        driverApi.trips(token, { period: selected, status: "completed", limit: 10 }),
        driverApi.earnings(token, selected),
        driverApi.profile(token),
      ]);
      setTrips(history.trips);
      setPage(history.page);
      setEarnings(summary);
      setRating(profile.rating.average);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load trip history.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  useEffect(() => { void load(period); }, [load, period]);

  const loadMore = async () => {
    if (!token || !page?.hasMore || !page.nextCursor || loadingMore) return;
    setLoadingMore(true);
    setError("");
    try {
      const result = await driverApi.trips(token, {
        period,
        status: "completed",
        cursor: page.nextCursor,
        limit: page.limit,
      });
      setTrips((current) => [...current, ...result.trips]);
      setPage(result.page);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load earlier trips.");
    } finally {
      setLoadingMore(false);
    }
  };

  const goBack = () => router.canGoBack() ? router.back() : router.replace("/(tabs)");

  return (
    <View style={styles.historyPage}>
      <View style={styles.historyHeader}>
        <Pressable accessibilityLabel="Go back" hitSlop={12} onPress={goBack}>
          <Ionicons name="arrow-back" size={24} color={colors.ink} />
        </Pressable>
        <Text style={styles.historyTitle}>Trip history</Text>
      </View>
      {loading && !earnings ? (
        <Loading label="Loading trip history…" />
      ) : (
        <ScrollView
          contentContainerStyle={styles.historyContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load(period, true)} />}
          showsVerticalScrollIndicator={false}
        >
          {error ? <ErrorBanner message={error} /> : null}
          <View style={styles.historySummary}>
            <Summary value={String(trips.length)} label="Trips shown" />
            <Summary value={money(earnings?.totalEarnings)} label="Earned" />
            <Summary value={rating === null ? "New" : rating.toFixed(1)} label="Avg rating" />
          </View>
          <View style={styles.periodTabs}>
            {periods.map((item) => {
              const active = period === item.value;
              return (
                <Pressable
                  accessibilityState={{ selected: active }}
                  key={item.value}
                  onPress={() => setPeriod(item.value)}
                  style={active ? styles.selectedPeriod : local.periodButton}
                >
                  <Text style={active ? styles.selectedPeriodText : styles.periodText}>{item.label}</Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={styles.completedTitle}>Completed trips</Text>
          {trips.length ? trips.map((trip) => <TripCard key={trip._id} trip={trip} />) : (
            <View style={local.empty}>
              <Ionicons name="navigate-outline" size={28} color={colors.muted} />
              <Text style={local.emptyTitle}>No completed trips</Text>
              <Text style={local.emptyCopy}>Trips completed in this period will appear here.</Text>
            </View>
          )}
          {page?.hasMore ? (
            <Pressable disabled={loadingMore} onPress={loadMore} style={styles.loadTrips}>
              {loadingMore ? <ActivityIndicator color={colors.navy} /> : <Text style={styles.loadTripsText}>Load earlier trips</Text>}
            </Pressable>
          ) : null}
        </ScrollView>
      )}
    </View>
  );
}

function Summary({ label, value }: { label: string; value: string }) {
  return <View><Text style={styles.summaryBig}>{value}</Text><Text style={styles.summaryLabel}>{label}</Text></View>;
}

function TripCard({ trip }: { trip: DriverTrip }) {
  const fare = trip.netPayout && trip.netPayout > 0 ? trip.netPayout : trip.totalPrice;
  return (
    <View style={styles.tripHistoryCard}>
      <View style={styles.tripHistoryTop}>
        <Text numberOfLines={2} style={styles.tripRoute}>{trip.deliveryAddress || trip.itemName}</Text>
        <Text style={styles.tripFare}>{money(fare)}</Text>
      </View>
      <View style={styles.tripHistoryBottom}>
        <Text numberOfLines={1} style={[styles.tripDetail, local.tripDetail]}>{trip.clientName || "Airgo customer"} · {tripDate(trip.updatedAt || trip.createdAt)}</Text>
        <Text style={styles.tripRating}>{trip.rating ? `★ ${trip.rating.score.toFixed(1)}` : "Not rated"}</Text>
      </View>
    </View>
  );
}

function Loading({ label }: { label: string }) {
  return <View style={local.center}><ActivityIndicator color={colors.navy} size="large" /><Text style={local.loadingText}>{label}</Text></View>;
}

function ErrorBanner({ message }: { message: string }) {
  return <View style={local.error}><Ionicons name="alert-circle-outline" size={18} color="#b42318" /><Text style={local.errorText}>{message}</Text></View>;
}

const local = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  loadingText: { marginTop: 12, color: colors.muted },
  error: { flexDirection: "row", gap: 8, alignItems: "center", padding: 12, marginBottom: 16, borderRadius: 12, backgroundColor: "#fff1f0" },
  errorText: { flex: 1, color: "#b42318", fontSize: 13 },
  empty: { alignItems: "center", padding: 30, borderRadius: 20, backgroundColor: colors.white },
  emptyTitle: { marginTop: 10, color: colors.ink, fontSize: 16, fontWeight: "600" },
  emptyCopy: { marginTop: 7, color: colors.muted, textAlign: "center" },
  tripDetail: { flex: 1, marginRight: 10 },
  periodButton: { paddingVertical: 14, paddingHorizontal: 12 },
});

import { useCallback, useEffect, useRef, useState } from "react";
import { useFocusEffect, useRouter } from "expo-router";
import {
  ActivityIndicator,
  Animated,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useAuth } from "../context/auth-context";
import { DriverAvatar } from "./driver-avatar";
import {
  driverApi,
  type AvailableRideRequest,
  type DriverDashboard,
  type FareNegotiation,
} from "../lib/driver-api";
import { FareNegotiationCard } from "./fare-negotiation-card";
import { Ionicons } from "../lib/icons";
import { currentCoordinates } from "../lib/current-location";
import { LiveRideRequestCard } from "./live-ride-request-card";
import { RequestRadiusCard } from "./request-radius-card";
import { colors, responsive, styles } from "./theme";

function money(value: number) {
  return `₦${Math.round(Number(value) || 0).toLocaleString()}`;
}

function onlineDuration(minutes: number) {
  if (minutes < 60) return `${Math.max(0, Math.round(minutes))} min`;
  return `${(minutes / 60).toFixed(1)} hrs`;
}

// Set when the driver switches themselves off, so we don't switch them straight back on
// (until the app is restarted). Otherwise drivers go online automatically once their wallet
// has the minimum balance.
let switchedOffByDriver = false;


export function HomeScreen() {
  const router = useRouter();
  const { token, user } = useAuth();
  const [dashboard, setDashboard] = useState<DriverDashboard | null>(null);
  const [requests, setRequests] = useState<AvailableRideRequest[]>([]);
  const [offers, setOffers] = useState<FareNegotiation[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingAvailability, setUpdatingAvailability] = useState(false);
  const [error, setError] = useState("");
  const switchProgress = useRef(new Animated.Value(0)).current;
  // The home screen refreshes every 10 seconds; never start a refresh while the last one is still running.
  const loadingHome = useRef(false);

  const loadHome = useCallback(async (showLoader = false) => {
    if (!token || loadingHome.current) return;
    loadingHome.current = true;
    if (showLoader) setLoading(true);
    setError("");
    try {
      const [dashboardResult, offerResult] = await Promise.all([
        driverApi.dashboard(token),
        driverApi.offers(token).catch(() => ({ offers: [] as FareNegotiation[] })),
      ]);
      let nextDashboard = dashboardResult;
      setOffers(offerResult.offers);
      const prepaid = nextDashboard.driverWallet;
      if (!nextDashboard.availability.isOnline && !switchedOffByDriver && prepaid
        && prepaid.balance > prepaid.minimumOnlineBalance) {
        try {
          const availability = await driverApi.setAvailability(token, true, await currentCoordinates());
          nextDashboard = { ...nextDashboard, availability: { ...nextDashboard.availability, ...availability } };
        } catch (reason) {
          setError(reason instanceof Error ? reason.message : "Could not put you online.");
        }
      }
      setDashboard(nextDashboard);
      if (nextDashboard.availability.isOnline) {
        // Without a location right now, Airgo matches requests to the last position it has for you,
        // the same one it used to notify you, so the requests you were told about still show.
        const coordinates = await currentCoordinates().catch((reason) => {
          setError(reason instanceof Error ? reason.message : "Could not get your location.");
          return undefined;
        });
        try {
          setRequests(await driverApi.availableRequests(token, coordinates));
        } catch (reason) {
          setRequests([]);
          setError(reason instanceof Error ? reason.message : "Could not load nearby requests.");
        }
      } else {
        setRequests([]);
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load your dashboard.");
    } finally {
      loadingHome.current = false;
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  // Refresh every 10 seconds while the home screen is open, so new requests and passenger
  // counter-offers show up without the driver pulling to refresh.
  // Partners who signed up before the vehicle photo was required: remind them to add it.
  const [needsVehiclePhoto, setNeedsVehiclePhoto] = useState(false);
  useFocusEffect(
    useCallback(() => {
      if (!token) return;
      driverApi.profile(token)
        .then((profile) => setNeedsVehiclePhoto(profile.documents?.vehiclePhotoUrl === "" && !profile.hireDriver))
        .catch(() => undefined);
    }, [token]),
  );

  useFocusEffect(
    useCallback(() => {
      void loadHome(true);
      const timer = setInterval(() => void loadHome(), 10_000);
      return () => clearInterval(timer);
    }, [loadHome]),
  );

  useEffect(() => {
    Animated.spring(switchProgress, {
      toValue: dashboard?.availability.isOnline ? 1 : 0,
      useNativeDriver: true,
      tension: 80,
      friction: 8,
    }).start();
  }, [dashboard?.availability.isOnline, switchProgress]);

  const toggleOnline = async () => {
    if (!token || !dashboard || updatingAvailability) return;
    const next = !dashboard.availability.isOnline;
    const prepaid = dashboard.driverWallet;
    if (next && prepaid && prepaid.balance <= prepaid.minimumOnlineBalance) {
      router.push("/wallet-top-up");
      return;
    }
    switchedOffByDriver = !next;
    setUpdatingAvailability(true);
    setError("");
    try {
      const coordinates = next ? await currentCoordinates() : undefined;
      const availability = await driverApi.setAvailability(token, next, coordinates);
      setDashboard((current) => current ? {
        ...current,
        availability: { ...current.availability, ...availability },
      } : current);
      setRequests(next ? await driverApi.availableRequests(token, coordinates) : []);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not update your availability.");
    } finally {
      setUpdatingAvailability(false);
    }
  };

  if (loading && !dashboard) {
    return <View style={local.center}><ActivityIndicator color={colors.navy} size="large" /><Text style={local.loading}>Loading your dashboard…</Text></View>;
  }

  if (!dashboard) {
    return (
      <View style={local.center}>
        <Ionicons name="cloud-offline-outline" size={34} color={colors.muted} />
        <Text style={local.errorTitle}>Dashboard unavailable</Text>
        <Text style={local.errorCopy}>{error}</Text>
        <Pressable style={local.retry} onPress={() => void loadHome(true)}><Text style={local.retryText}>Try again</Text></Pressable>
      </View>
    );
  }

  const isOnline = dashboard.availability.isOnline;
  const prepaid = dashboard.driverWallet;
  const lowBalance = Boolean(prepaid && prepaid.balance <= prepaid.minimumOnlineBalance);
  const displayName = dashboard.driver.name || user?.name || "Driver";
  const vehicleDescription = dashboard.vehicle
    ? [dashboard.vehicle.name, dashboard.vehicle.type, dashboard.vehicle.vehicleNumber].filter(Boolean).join(" · ")
    : dashboard.registeredVehicle
      ? [dashboard.registeredVehicle.make, dashboard.registeredVehicle.colour, dashboard.registeredVehicle.plate, "Registered at signup"].filter(Boolean).join(" · ")
      : "No vehicle registered or assigned";
  const activeTrip = dashboard.activeTrip;

  return (
    <View style={styles.page}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 28 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); void loadHome(); }} />}
      >
        <View style={[styles.header, { paddingHorizontal: responsive.horizontal }]}>
          <View style={styles.headerRow}>
            <Text style={styles.logo}>Airgo<Text style={styles.logoAccent}>.ng</Text></Text>
            <View style={local.live}><View style={local.liveDot} /><Text style={local.liveText}>LIVE</Text></View>
          </View>
          <View style={styles.profileRow}>
            <DriverAvatar name={displayName} photo={dashboard.driver.profileImageUrl} style={[styles.avatar, local.avatar]} textStyle={local.initials} />
            <View style={styles.profileCopy}><Text style={styles.name}>{displayName}</Text><Text numberOfLines={1} style={styles.vehicle}>{vehicleDescription}</Text></View>
            <View style={styles.rating}><Ionicons name="star" size={14} color={colors.yellow} /><Text style={styles.ratingText}>{dashboard.rating.average ?? "New"}</Text></View>
          </View>
        </View>

        <View style={[styles.content, { paddingHorizontal: responsive.horizontal }]}>
          {error ? <View style={local.errorBanner}><Ionicons name="alert-circle-outline" size={18} color="#b42318" /><Text style={local.errorBannerText}>{error}</Text></View> : null}
          {needsVehiclePhoto ? (
            <Pressable accessibilityRole="button" onPress={() => router.push("/documents")} style={local.vehiclePhotoBanner}>
              <Ionicons name="camera-outline" size={18} color={colors.navy} />
              <Text style={local.vehiclePhotoText}>Add a photo of your bike or car with the number plate showing. Airgo needs it to check your account.</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.navy} />
            </Pressable>
          ) : null}

          <Animated.View style={[styles.onlineCard, !isOnline && styles.offlineCard]}>
            <View style={[styles.onlineDot, !isOnline && styles.offlineDot]} />
            <View style={styles.availabilityCopy}>
              <Text style={styles.onlineTitle}>{isOnline ? "You are online" : "You are offline"}</Text>
              <Text style={styles.onlineSubtitle}>{isOnline ? (requests.length ? "Ride requests appear below" : "Waiting for a ride request") : "You will not receive ride requests"}</Text>
            </View>
            {updatingAvailability ? <ActivityIndicator color={colors.navy} /> : (
              <Pressable onPress={toggleOnline} accessibilityRole="switch" accessibilityState={{ checked: isOnline }} style={[styles.switchTrack, !isOnline && styles.offlineSwitch]}>
                <Animated.View style={[styles.switchKnob, { transform: [{ translateX: switchProgress.interpolate({ inputRange: [0, 1], outputRange: [0, 23] }) }] }]} />
              </Pressable>
            )}
          </Animated.View>

          {!isOnline ? (
            <Pressable disabled={!lowBalance} onPress={() => router.push("/wallet-top-up")} style={styles.offlineAlert}>
              <Ionicons name="alert-circle-outline" size={20} color={colors.alert} />
              <Text style={styles.offlineAlertText}>
                {lowBalance && prepaid
                  ? `Your wallet balance is too low. Top up at least ${money(prepaid.minimumTopUp || 1000)} and you will go online automatically.`
                  : "You are offline. Turn on availability to receive ride requests."}
              </Text>
            </Pressable>
          ) : null}
          <RequestRadiusCard token={token || ""} onChanged={() => void loadHome()} />
          {activeTrip ? <Pressable onPress={() => router.push("/(tabs)/active-trip")} style={local.activeTrip}><Ionicons name="car-outline" size={22} color={colors.navy} /><View style={{ flex: 1 }}><Text style={local.activeTitle}>Open active trip map</Text><Text numberOfLines={1} style={local.activeText}>{activeTrip.itemName || "Current trip"} · {activeTrip.status}</Text></View><Ionicons name="chevron-forward" size={18} color={colors.navy} /></Pressable> : null}

          <View style={styles.wallet}>
            <Ionicons name="wallet-outline" size={23} color={colors.white} />
            <View style={{ marginLeft: 22 }}><Text style={styles.walletLabel}>Wallet balance</Text><Text style={styles.walletValue}>{money(prepaid?.balance || 0)}</Text></View>
            <Pressable accessibilityRole="button" hitSlop={10} onPress={() => router.push("/wallet-top-up")} style={{ marginLeft: "auto" }}><Text style={styles.topUp}>Top up</Text></Pressable>
          </View>

          <View style={styles.stats}>
            {[[String(dashboard.stats.tripsToday), "Trips today"], [money(dashboard.stats.earningsToday), "Earned today"], [onlineDuration(dashboard.availability.onlineMinutesToday), "Online"]].map(([value, label]) => (
              <View key={label} style={styles.stat}><Text style={styles.statValue}>{value}</Text><Text style={styles.statLabel}>{label}</Text></View>
            ))}
          </View>

          {offers.length ? (
            <>
              <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Fare offers</Text></View>
              {offers.map((offer) => (
                <FareNegotiationCard key={offer._id} offer={offer} token={token || ""} onChanged={() => void loadHome()} />
              ))}
            </>
          ) : null}

          <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Ride requests</Text></View>
          {!isOnline ? <EmptyRequests message="Go online to load nearby requests." /> : requests.length ? requests.slice(0, 3).map((request) => (
            <LiveRideRequestCard currentUserId={dashboard.driver._id || user?.id || ""} key={request._id} onAccepted={() => router.push("/(tabs)/active-trip")} onChanged={() => loadHome()} request={request} token={token || ""} />
          )) : <EmptyRequests title="No ride requests right now" message="You will be notified the moment one comes in nearby." />}
        </View>
      </ScrollView>
    </View>
  );
}

function EmptyRequests({ message, title }: { message: string; title?: string }) {
  return (
    <View style={local.empty}>
      <Ionicons name="navigate-outline" size={22} color={colors.muted} />
      {title ? <Text style={local.emptyTitle}>{title}</Text> : null}
      <Text style={local.emptyText}>{message}</Text>
    </View>
  );
}

const local = StyleSheet.create({
  vehiclePhotoBanner: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 12, padding: 12, borderRadius: 12, backgroundColor: "#eef0ff" },
  vehiclePhotoText: { flex: 1, color: colors.navy, fontSize: 13, lineHeight: 18 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 30, backgroundColor: colors.background },
  loading: { marginTop: 14, color: colors.muted },
  errorTitle: { marginTop: 14, color: colors.ink, fontSize: 20, fontWeight: "700" },
  errorCopy: { marginTop: 8, color: colors.muted, textAlign: "center" },
  retry: { marginTop: 20, paddingHorizontal: 22, paddingVertical: 12, borderRadius: 12, backgroundColor: colors.yellow },
  retryText: { color: colors.ink, fontWeight: "600" },
  avatar: { alignItems: "center", justifyContent: "center", backgroundColor: colors.navy },
  initials: { color: colors.white, fontWeight: "700" },
  live: { flexDirection: "row", alignItems: "center", gap: 5 },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.green },
  liveText: { color: colors.muted, fontSize: 11, fontWeight: "700" },
  errorBanner: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 12, padding: 11, borderRadius: 12, backgroundColor: "#fff1f0" },
  errorBannerText: { flex: 1, color: "#b42318", fontSize: 13 },
  activeTrip: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 12, padding: 14, borderRadius: 15, backgroundColor: "#eeeeff" },
  activeTitle: { color: colors.navy, fontWeight: "700" },
  activeText: { marginTop: 3, color: colors.muted, fontSize: 13 },
  currency: { marginLeft: "auto", color: "#d9d7ff", fontSize: 12, fontWeight: "600" },
  empty: { marginTop: 14, alignItems: "center", padding: 28, borderRadius: 18, backgroundColor: "#fff" },
  emptyTitle: { marginTop: 14, color: colors.ink, fontSize: 16, textAlign: "center" },
  emptyText: { marginTop: 10, color: colors.muted, textAlign: "center", lineHeight: 20 },
});

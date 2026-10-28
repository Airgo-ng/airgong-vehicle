import * as Location from "expo-location";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Constants from "expo-constants";
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from "react-native-maps";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "../context/auth-context";
import { startCall, useIncomingCallWatcher } from "../lib/calls-api";
import { driverApi, type DriverBooking } from "../lib/driver-api";
import {
  drivingRoute,
  type Coordinate,
  type DrivingRoute,
} from "../lib/mapbox-directions";
import { Ionicons } from "../lib/icons";
import { formatMetres, metresBetween, routeProgress } from "../lib/route-progress";
import { AndroidRouteMap } from "./android-route-map";
import { TripCompleteScreen } from "./trip-complete-screen";
import { colors } from "./theme";

const PRE_TRIP_STATUSES = [
  "Pending Escrow",
  "Accepted",
  "Paid",
  "Paid - Escrow Secured",
  "Approved for Disbursement",
  "Confirmed",
];

function pickupAddress(value?: string) {
  if (!value) return "Customer pickup";
  const match = value.match(/From:\s*(.*?)\s*\|\s*To:/i);
  return match?.[1]?.trim() || value;
}

function dropoffAddress(value?: string) {
  if (!value) return "Trip drop-off";
  const match = value.match(/To:\s*(.*?)\s*\|\s*Distance:/i);
  return match?.[1]?.trim() || "Trip drop-off";
}

function routeDistance(meters?: number) {
  if (!meters) return "Calculating distance";
  return meters < 1000 ? `${Math.round(meters)} m` : `${(meters / 1000).toFixed(1)} km`;
}

function routeDuration(seconds?: number) {
  if (!seconds) return "Calculating ETA";
  const minutes = Math.max(1, Math.round(seconds / 60));
  return `${minutes} min`;
}

// Android uses Google Maps once the build has a key (GOOGLE_MAPS_ANDROID_API_KEY on EAS); older builds
// without one keep the web map.
const googleMapsEnabled = Boolean((Constants.expoConfig?.extra as { googleMapsEnabled?: boolean } | undefined)?.googleMapsEnabled);
const useWebMap = Platform.OS === "android" && !googleMapsEnabled;
// Bright blue with a white edge, readable on both the day and the night map.
const ROUTE_COLOR = "#2563EB";

export function ActiveTripMapScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { token } = useAuth();
  const map = useRef<MapView>(null);
  const routeRefreshAt = useRef(0);
  const routeSequence = useRef(0);
  const [trip, setTrip] = useState<DriverBooking | null>(null);
  useIncomingCallWatcher(token, Boolean(trip?._id));
  const [driverPosition, setDriverPosition] = useState<Coordinate | null>(null);
  const [route, setRoute] = useState<DrivingRoute | null>(null);
  const [loading, setLoading] = useState(true);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [error, setError] = useState("");
  const [locationWarning, setLocationWarning] = useState("");
  const [updatingTrip, setUpdatingTrip] = useState(false);
  // Height of the trip card over the bottom of the map, so the route is framed in the part left visible.
  const [sheetHeight, setSheetHeight] = useState(330);
  // The map keeps the route framed until the driver moves it by hand; "re-centre" turns that back on.
  const [autoFit, setAutoFit] = useState(true);

  const pickup = useMemo<Coordinate | null>(() => {
    const coordinates = trip?.pickupCoords?.coordinates;
    if (!coordinates || coordinates.length !== 2) return null;
    const [longitude, latitude] = coordinates;
    return Number.isFinite(longitude) && Number.isFinite(latitude)
      ? [longitude, latitude]
      : null;
  }, [trip?.pickupCoords?.coordinates]);

  const tripStarted = trip?.status === "Trip Started" || trip?.status === "Trip End Pending";
  // Airgo welcome offer on this trip: the customer pays less and Airgo tops up the driver's wallet.
  const offer = trip?.welcomeOffer && ["reserved", "held", "credited"].includes(trip.welcomeOffer.status) && trip.welcomeOffer.discount > 0 ? trip.welcomeOffer : null;
  const destination = useMemo<Coordinate | null>(() => {
    if (!tripStarted) return pickup;
    const coordinates = trip?.dropoffCoords?.coordinates;
    if (!coordinates || coordinates.length !== 2) return null;
    const [longitude, latitude] = coordinates;
    return Number.isFinite(longitude) && Number.isFinite(latitude)
      ? [longitude, latitude]
      : null;
  }, [pickup, tripStarted, trip?.dropoffCoords?.coordinates]);

  const loadTrip = useCallback(async () => {
    if (!token) return;
    setError("");
    try {
      const response = await driverApi.activeTrip(token);
      setTrip(response.trip);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load the active trip.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      void loadTrip();
    }, [loadTrip]),
  );

  const refreshRoute = useCallback(async (origin: Coordinate, target: Coordinate) => {
    const sequence = ++routeSequence.current;
    routeRefreshAt.current = Date.now();
    try {
      const nextRoute = await drivingRoute(origin, target);
      if (sequence !== routeSequence.current) return;
      setRoute(nextRoute);
      setLocationWarning("");
    } catch (reason) {
      if (sequence === routeSequence.current) {
        setLocationWarning(reason instanceof Error ? reason.message : "Could not refresh directions.");
      }
    }
  }, []);

  useEffect(() => {
    routeSequence.current += 1;
    routeRefreshAt.current = 0;
    setRoute(null);
  }, [trip?._id, destination]);

  useEffect(() => {
    if (!token || !trip || !pickup) return;
    let active = true;
    let subscription: Location.LocationSubscription | undefined;

    void (async () => {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!active) return;
      if (permission.status !== Location.PermissionStatus.GRANTED) {
        setPermissionDenied(true);
        return;
      }
      setPermissionDenied(false);

      const onLocation = async (location: Location.LocationObject) => {
        if (!active) return;
        const position: Coordinate = [location.coords.longitude, location.coords.latitude];
        setDriverPosition(position);
        if (destination && Date.now() - routeRefreshAt.current >= 30_000) {
          void refreshRoute(position, destination);
        }
        try {
          await driverApi.updateLocation(token, location.coords.latitude, location.coords.longitude);
        } catch (reason) {
          if (active) setLocationWarning(reason instanceof Error ? reason.message : "Could not update your location.");
        }
      };

      // Don't wait for a fresh fix before following the phone: on some Android phones it never comes
      // indoors. A position from the last 2 minutes gets the map and directions going straight away.
      const known = await Location.getLastKnownPositionAsync({ maxAge: 2 * 60_000 }).catch(() => null);
      if (known) await onLocation(known);
      if (!active) return;
      subscription = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.High, distanceInterval: 10, timeInterval: 5_000 },
        (location) => { void onLocation(location); },
      );
    })().catch((reason) => {
      if (active) setError(reason instanceof Error ? reason.message : "Could not start location tracking.");
    });

    return () => {
      active = false;
      subscription?.remove();
    };
  }, [destination, pickup, refreshRoute, token, trip?._id]);

  // How far along the route the driver is: the road still ahead, live distance and time left, next turn.
  const progress = useMemo(
    () => (route && driverPosition ? routeProgress(route, driverPosition) : null),
    [route, driverPosition],
  );
  const remainingRoute = progress?.remaining ?? route?.coordinates ?? [];
  const routeEnd = remainingRoute[remainingRoute.length - 1];
  // Roads don't always reach the exact pin (a compound, a side street): a dotted line covers the last bit.
  const showFinalApproach = Boolean(destination && routeEnd && metresBetween(routeEnd, destination) > 20);

  // Driven well off the drawn route (a missed turn, a different road): fetch a new one straight away.
  useEffect(() => {
    if (!progress?.offRoute || !driverPosition || !destination) return;
    if (Date.now() - routeRefreshAt.current < 10_000) return;
    void refreshRoute(driverPosition, destination);
  }, [progress?.offRoute, driverPosition, destination, refreshRoute]);

  useEffect(() => {
    if (useWebMap || !autoFit || !driverPosition || !destination) return;
    const coordinates = (remainingRoute.length > 1 ? [...remainingRoute, destination] : [driverPosition, destination])
      .map(([longitude, latitude]) => ({ latitude, longitude }));
    // Room for the back button and status pill on top, the trip card below, and half a marker on each side.
    map.current?.fitToCoordinates(coordinates, {
      animated: true,
      edgePadding: { top: insets.top + 90, right: 48, bottom: sheetHeight + 36, left: 48 },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoFit, driverPosition, destination, route, insets.top, sheetHeight]);

  const openTurnByTurn = () => {
    if (!destination) return;
    const [longitude, latitude] = destination;
    const web = `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}&travelmode=driving`;
    const app = Platform.OS === "android" ? `google.navigation:q=${latitude},${longitude}&mode=d` : web;
    void Linking.openURL(app).catch(() => Linking.openURL(web));
  };

  const markArrived = async () => {
    if (!token || !trip || updatingTrip || !PRE_TRIP_STATUSES.includes(trip.status)) return;
    setUpdatingTrip(true);
    setError("");
    try {
      const response = await driverApi.markArrived(token, trip._id);
      setTrip(response.booking);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not record your arrival.");
    } finally {
      setUpdatingTrip(false);
    }
  };

  const advanceTrip = async () => {
    if (!token || !trip || updatingTrip) return;
    setUpdatingTrip(true);
    setError("");
    try {
      const response = trip.status === "Trip Started"
        ? await driverApi.endTrip(token, trip._id)
        : await driverApi.startTrip(token, trip._id);
      setTrip(response.booking);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not update the trip.");
    } finally {
      setUpdatingTrip(false);
    }
  };

  if (loading) return <StatusView icon="locate-outline" message="Loading active trip…" loading />;
  if (!trip) return <StatusView icon="car-outline" message={error || "You do not have an active trip."} onBack={() => router.replace("/(tabs)")} />;
  if (["Trip Ended", "Completed", "Completed & Awaiting Disbursement", "Completed & Disbursed", "Paid Out"].includes(trip.status)) {
    return <TripCompleteScreen trip={trip} onBack={() => router.replace("/(tabs)")} />;
  }
  if (!pickup) return <StatusView icon="location-outline" message="This booking has no pickup coordinates. Create a new test ride after restarting the updated backend." onBack={() => router.back()} />;
  if (permissionDenied) return <StatusView icon="location-outline" message="Precise foreground location is required for trip navigation." action="Open settings" onAction={() => void Linking.openSettings()} onBack={() => router.back()} />;

  const canArrive = PRE_TRIP_STATUSES.includes(trip.status) && !trip.driverArrivedAt;
  const canStart = PRE_TRIP_STATUSES.includes(trip.status) && Boolean(trip.driverArrivedAt);
  const canEnd = trip.status === "Trip Started";
  const actionLabel = canArrive
    ? "I've arrived"
    : canStart
      ? "Start trip"
      : canEnd
        ? "Complete trip"
        : "Trip completed";
  const canAdvance = canArrive || canStart || canEnd;

  return (
    <View style={local.page}>
      {useWebMap ? (
        <AndroidRouteMap
          driverPosition={driverPosition}
          onError={setLocationWarning}
          destination={destination}
          destinationLabel={tripStarted ? "Trip drop-off" : "Customer pickup"}
          routeCoordinates={route?.coordinates || []}
        />
      ) : (
        <MapView
          provider={Platform.OS === "android" ? PROVIDER_GOOGLE : undefined}
          showsUserLocation={false}
          initialRegion={{ latitude: pickup[1], longitude: pickup[0], latitudeDelta: 0.04, longitudeDelta: 0.04 }}
          mapType="standard"
          ref={map}
          showsCompass
          showsMyLocationButton={false}
          style={local.map}
          toolbarEnabled={false}
          showsTraffic
          showsBuildings
          showsIndoors={false}
          onPanDrag={() => setAutoFit(false)}
          onRegionChangeComplete={(_, details) => { if (details?.isGesture) setAutoFit(false); }}
        >
          {remainingRoute.length > 1 ? (
            <>
              <Polyline coordinates={remainingRoute.map(([longitude, latitude]) => ({ latitude, longitude }))} strokeColor={colors.white} strokeWidth={10} lineCap="round" lineJoin="round" zIndex={1} />
              <Polyline coordinates={remainingRoute.map(([longitude, latitude]) => ({ latitude, longitude }))} strokeColor={ROUTE_COLOR} strokeWidth={6} lineCap="round" lineJoin="round" zIndex={2} />
            </>
          ) : null}
          {showFinalApproach && routeEnd && destination ? (
            <Polyline coordinates={[routeEnd, destination].map(([longitude, latitude]) => ({ latitude, longitude }))} strokeColor={ROUTE_COLOR} strokeWidth={4} lineDashPattern={[6, 8]} zIndex={2} />
          ) : null}
          {destination ? <Marker anchor={{ x: 0.5, y: 0.5 }} coordinate={{ latitude: destination[1], longitude: destination[0] }} title={tripStarted ? "Trip drop-off" : "Customer pickup"}><View style={local.pickupMarker}><Ionicons name={tripStarted ? "flag-outline" : "person-outline"} color={colors.white} size={18} /></View></Marker> : null}
          {driverPosition ? <Marker anchor={{ x: 0.5, y: 0.5 }} coordinate={{ latitude: driverPosition[1], longitude: driverPosition[0] }} title="Your location"><View style={local.driverMarker}><Ionicons name="car-outline" color={colors.navy} size={17} /></View></Marker> : null}
        </MapView>
      )}

      <View style={[local.topBar, { top: insets.top + 10 }]}>
        <Pressable accessibilityLabel="Back" onPress={() => router.back()} style={local.circleButton}><Ionicons name="arrow-back" color={colors.ink} size={22} /></Pressable>
        <View style={local.statusPill}><View style={local.statusDot} /><Text style={local.statusText}>{trip.status}</Text></View>
        <Pressable accessibilityLabel="Refresh route" onPress={() => driverPosition && destination && void refreshRoute(driverPosition, destination)} style={local.circleButton}><Ionicons name="refresh" color={colors.ink} size={20} /></Pressable>
      </View>

      {!useWebMap ? (
        <View pointerEvents="box-none" style={[local.mapActions, { bottom: sheetHeight + 14 }]}>
          {!autoFit ? (
            <Pressable accessibilityLabel="Re-centre on the route" onPress={() => setAutoFit(true)} style={local.circleButton}>
              <Ionicons name="locate" color={colors.navy} size={21} />
            </Pressable>
          ) : null}
          <Pressable accessibilityLabel="Open turn-by-turn directions in Google Maps" onPress={openTurnByTurn} style={[local.circleButton, local.mapActionGap]}>
            <Ionicons name="navigate" color={colors.navy} size={20} />
          </Pressable>
        </View>
      ) : null}

      <View onLayout={(event) => setSheetHeight(Math.round(event.nativeEvent.layout.height))} style={[local.sheet, { paddingBottom: Math.max(insets.bottom, 18) }]}>
        {error || locationWarning || (tripStarted && !destination) ? <View style={local.warning}><Ionicons name="alert-circle-outline" size={17} color="#b42318" /><Text style={local.warningText}>{error || locationWarning || "Drop-off coordinates are missing for this trip. Directions cannot be shown; complete the trip when you reach the destination."}</Text></View> : null}
        <Text style={local.eyebrow}>{tripStarted ? "NAVIGATE TO DROP-OFF" : "NAVIGATE TO PICKUP"}</Text>
        <Text style={local.title}>{tripStarted ? dropoffAddress(trip.deliveryAddress) : pickupAddress(trip.deliveryAddress)}</Text>
        <View style={local.metrics}>
          <Text style={local.metricStrong}>{routeDuration(progress?.remainingSeconds ?? route?.durationSeconds)}</Text>
          <Text style={local.metricDivider}>·</Text>
          <Text style={local.metric}>{routeDistance(progress?.remainingMeters ?? route?.distanceMeters)}</Text>
        </View>
        {progress?.nextInstruction || route?.instructions[0] ? (
          <View style={local.instruction}>
            <Ionicons name="navigate-outline" size={20} color={colors.navy} />
            <Text style={local.instructionText}>
              {progress?.nextInstruction
                ? `${progress.metresToNext !== undefined && progress.metresToNext > 30 ? `In ${formatMetres(progress.metresToNext)}: ` : ""}${progress.nextInstruction}`
                : route?.instructions[0]}
            </Text>
          </View>
        ) : null}
        <View style={local.customerRow}>
          <View style={local.customerAvatar}><Text style={local.customerInitial}>{trip.clientName?.[0]?.toUpperCase() || "C"}</Text></View>
          <View style={local.customerCopy}><Text style={local.customerName}>{trip.clientName || "Airgo customer"}</Text><Text style={local.customerMeta}>{trip.delivery ? "Sender" : tripStarted ? "Trip passenger" : "Customer pickup"} · {trip.ridePaymentMethod === "Bank transfer" ? "Pays by transfer" : "Pays cash"}</Text></View>
          <Pressable accessibilityLabel="Message customer" onPress={() => router.push({ pathname: "/trip-chat", params: { bookingId: trip._id, title: trip.clientName || "Customer" } })} style={local.callButton}><Ionicons name="chatbubble-outline" size={19} color={colors.navy} /></Pressable>
          <Pressable accessibilityLabel="Call customer" onPress={() => startCall(trip._id, trip.clientName || "Customer")} style={[local.callButton, local.callGap]}><Ionicons name="call-outline" size={19} color={colors.navy} /></Pressable>
        </View>
        {offer ? (
          <View style={local.offer} accessibilityRole="summary">
            <Ionicons name="pricetag-outline" size={20} color={colors.green} />
            <Text style={local.offerText}>
              <Text style={local.offerStrong}>Collect ₦{offer.customerPays.toLocaleString()} from the customer.</Text>
              {` Airgo welcome offer (${offer.percent}% off): Airgo adds ₦${offer.discount.toLocaleString()} to your bonus wallet after the trip, so you still get the full ₦${(offer.customerPays + offer.discount).toLocaleString()}.`}
            </Text>
          </View>
        ) : null}
        {trip.delivery ? (
          <View style={local.delivery}>
            <Text style={local.deliveryLabel}>DELIVER TO</Text>
            <View style={local.deliveryRow}>
              <View style={[local.customerCopy, local.noIndent]}>
                <Text style={local.customerName}>{trip.delivery.recipientName || "Recipient"}</Text>
                <Text style={local.customerMeta}>{trip.delivery.recipientPhone || "No phone number given"}</Text>
              </View>
              {trip.delivery.recipientPhone ? (
                <Pressable accessibilityLabel="Call recipient" onPress={() => void Linking.openURL(`tel:${trip.delivery?.recipientPhone}`)} style={local.callButton}>
                  <Ionicons name="call-outline" size={19} color={colors.navy} />
                </Pressable>
              ) : null}
            </View>
            <Text style={local.deliveryMeta}>
              {[trip.delivery.packageSize ? `${trip.delivery.packageSize} package` : "Package", trip.delivery.fragile ? "Fragile, handle with care" : "",
                trip.delivery.payer === "dropoff" ? "Recipient pays on delivery" : "Sender pays at pickup"].filter(Boolean).join(" · ")}
            </Text>
            {trip.delivery.description ? <Text style={local.deliveryMeta}>{trip.delivery.description}</Text> : null}
          </View>
        ) : null}
        <Pressable disabled={!canAdvance || updatingTrip} onPress={() => void (canArrive ? markArrived() : advanceTrip())} style={[local.arriveButton, (!canAdvance || updatingTrip) && local.disabledButton]}>
          {updatingTrip ? <ActivityIndicator color={colors.ink} /> : <Text style={local.arriveText}>{actionLabel}</Text>}
        </Pressable>
      </View>
    </View>
  );
}

function StatusView({ action, icon, loading = false, message, onAction, onBack }: { action?: string; icon: string; loading?: boolean; message: string; onAction?: () => void; onBack?: () => void }) {
  return <View style={local.statusPage}>{loading ? <ActivityIndicator color={colors.navy} size="large" /> : <Ionicons name={icon} color={colors.navy} size={38} />}<Text style={local.statusMessage}>{message}</Text>{action && onAction ? <Pressable onPress={onAction} style={local.settingsButton}><Text style={local.settingsText}>{action}</Text></Pressable> : null}{onBack ? <Pressable onPress={onBack}><Text style={local.backText}>Back to home</Text></Pressable> : null}</View>;
}

const local = StyleSheet.create({
  offer: { flexDirection: "row", alignItems: "flex-start", gap: 8, marginTop: 14, padding: 12, borderRadius: 12, backgroundColor: "#E6F5EF" },
  offerText: { flex: 1, color: "#1A1A18", fontSize: 13.5, lineHeight: 19 },
  offerStrong: { fontWeight: "700" },
  delivery: { marginTop: 12, padding: 12, borderRadius: 14, backgroundColor: "#f4f4fb", gap: 4 },
  deliveryLabel: { color: colors.muted, fontSize: 11, fontWeight: "700", letterSpacing: 0.6 },
  deliveryRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  deliveryMeta: { color: colors.muted, fontSize: 13, lineHeight: 18 },
  noIndent: { marginLeft: 0 },
  page: { flex: 1, backgroundColor: colors.background },
  map: { flex: 1 },
  topBar: { position: "absolute", left: 18, right: 18, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  mapActions: { position: "absolute", right: 18, alignItems: "flex-end" },
  mapActionGap: { marginTop: 10 },
  circleButton: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: colors.white, shadowColor: "#000", shadowOpacity: 0.12, shadowRadius: 8, elevation: 4 },
  statusPill: { flexDirection: "row", alignItems: "center", gap: 7, maxWidth: "65%", paddingHorizontal: 14, height: 40, borderRadius: 20, backgroundColor: colors.white },
  statusDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.green },
  statusText: { color: colors.ink, fontSize: 12, fontWeight: "600" },
  pickupMarker: { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center", backgroundColor: colors.navy, borderWidth: 3, borderColor: colors.white },
  driverMarker: { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center", backgroundColor: colors.yellow, borderWidth: 3, borderColor: colors.white },
  sheet: { position: "absolute", left: 0, right: 0, bottom: 0, padding: 22, borderTopLeftRadius: 26, borderTopRightRadius: 26, backgroundColor: colors.white, shadowColor: "#000", shadowOpacity: 0.16, shadowRadius: 14, elevation: 10 },
  warning: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 12, padding: 10, borderRadius: 10, backgroundColor: "#fff1f0" },
  warningText: { flex: 1, color: "#b42318", fontSize: 12 },
  eyebrow: { color: colors.navy, fontSize: 10, fontWeight: "700", letterSpacing: 1 },
  title: { marginTop: 7, color: colors.ink, fontSize: 20, fontWeight: "700" },
  metrics: { flexDirection: "row", alignItems: "center", marginTop: 8 },
  metricStrong: { color: colors.green, fontSize: 15, fontWeight: "700" },
  metricDivider: { marginHorizontal: 8, color: colors.muted },
  metric: { color: colors.muted, fontSize: 14 },
  instruction: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 16, padding: 13, borderRadius: 13, backgroundColor: "#eeeeff" },
  instructionText: { flex: 1, color: colors.ink, fontSize: 14, lineHeight: 19 },
  customerRow: { flexDirection: "row", alignItems: "center", marginTop: 18 },
  customerAvatar: { width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center", backgroundColor: colors.navy },
  customerInitial: { color: colors.white, fontWeight: "700" },
  customerCopy: { flex: 1, marginLeft: 12 },
  customerName: { color: colors.ink, fontSize: 15, fontWeight: "600" },
  customerMeta: { marginTop: 3, color: colors.muted, fontSize: 12 },
  callButton: { width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center", backgroundColor: "#eeeeff" },
  callGap: { marginLeft: 8 },
  arriveButton: { minHeight: 52, marginTop: 18, alignItems: "center", justifyContent: "center", borderRadius: 15, backgroundColor: colors.yellow },
  disabledButton: { backgroundColor: "#e8e8e4" },
  arriveText: { color: colors.ink, fontSize: 16, fontWeight: "700" },
  statusPage: { flex: 1, alignItems: "center", justifyContent: "center", padding: 30, backgroundColor: colors.background },
  statusMessage: { marginTop: 16, color: colors.ink, fontSize: 16, lineHeight: 23, textAlign: "center" },
  settingsButton: { marginTop: 20, paddingHorizontal: 22, paddingVertical: 13, borderRadius: 13, backgroundColor: colors.yellow },
  settingsText: { color: colors.ink, fontWeight: "700" },
  backText: { marginTop: 20, color: colors.navy, fontWeight: "600" },
});

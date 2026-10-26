import { useFocusEffect, useRouter } from "expo-router";
import * as Linking from "expo-linking";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { useAuth } from "../context/auth-context";
import { DriverAvatar } from "./driver-avatar";
import {
  driverApi,
  type DriverProfile,
  type DriverWallet,
  type NotificationPreferences,
} from "../lib/driver-api";
import { Ionicons } from "../lib/icons";
import { sendTestNotification } from "../lib/notifications";
import { colors, styles } from "./theme";

const notificationLabels: Array<[keyof NotificationPreferences, string]> = [
  ["rideRequests", "Ride requests"],
  ["tripUpdates", "Trip updates"],
  ["chatMessages", "Chat messages"],
  ["payouts", "Payout updates"],
  ["promotions", "Promotions"],
];

function money(value: number) {
  return `₦${Math.round(Number(value) || 0).toLocaleString()}`;
}

export function AccountScreen() {
  const router = useRouter();
  const { logout, token, user } = useAuth();
  const [profile, setProfile] = useState<DriverProfile | null>(null);
  const [wallet, setWallet] = useState<DriverWallet | null>(null);
  const [preferences, setPreferences] = useState<NotificationPreferences>({});
  const [updatingPreference, setUpdatingPreference] = useState<keyof NotificationPreferences | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async (refresh = false) => {
    if (!token) return;
    if (refresh) setRefreshing(true);
    else setLoading(true);
    setError("");
    try {
      const [nextProfile, nextWallet, nextPreferences] = await Promise.all([
        driverApi.profile(token),
        driverApi.wallet(token),
        driverApi.notificationPreferences(token),
      ]);
      setProfile(nextProfile);
      setWallet(nextWallet);
      setPreferences(nextPreferences);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load your account.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  // Reload when the tab opens again, e.g. after editing personal details or documents.
  useFocusEffect(useCallback(() => { void load(); }, [load]));

  const [testingPush, setTestingPush] = useState(false);
  const testPush = async () => {
    if (!token) return;
    setTestingPush(true);
    try {
      Alert.alert("Notifications", await sendTestNotification(token));
    } catch (reason) {
      Alert.alert("Notifications", reason instanceof Error ? reason.message : "Could not send a test notification.");
    } finally {
      setTestingPush(false);
    }
  };

  const updatePreference = async (key: keyof NotificationPreferences, value: boolean) => {
    if (!token || updatingPreference) return;
    const previous = preferences;
    setPreferences((current) => ({ ...current, [key]: value }));
    setUpdatingPreference(key);
    setError("");
    try {
      setPreferences(await driverApi.updateNotificationPreferences(token, { [key]: value }));
    } catch (reason) {
      setPreferences(previous);
      setError(reason instanceof Error ? reason.message : "Could not update notification settings.");
    } finally {
      setUpdatingPreference(null);
    }
  };

  const driver = profile?.driver;
  const vehicle = profile?.vehicle;
  const registeredVehicle = profile?.registeredVehicle;
  const name = driver?.name || user?.name || "Airgo driver";
  const vehicleName = vehicle ? [vehicle.name, vehicle.type].filter(Boolean).join(" · ") : "No vehicle assigned";
  const photoCount = vehicle ? new Set([vehicle.image, ...(vehicle.images || [])].filter(Boolean)).size : 0;
  const rating = profile?.rating.average;

  if (loading && !profile) {
    return <View style={local.center}><ActivityIndicator color={colors.navy} size="large" /><Text style={local.loadingText}>Loading account…</Text></View>;
  }

  return (
    <ScrollView
      contentContainerStyle={styles.accountContent}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load(true)} />}
      style={styles.accountPage}
    >
      <Text style={styles.accountTitle}>Account</Text>
      {error ? <View style={local.error}><Ionicons name="alert-circle-outline" size={18} color="#b42318" /><Text style={local.errorText}>{error}</Text></View> : null}
      <View style={styles.driverCard}>
        <DriverAvatar name={name} photo={driver?.profileImageUrl} style={[styles.driverAvatar, local.avatar]} textStyle={local.initials} />
        <View style={local.driverCopy}>
          <Text style={styles.driverName}>{name}</Text>
          <Text style={styles.driverPhone}>{driver?.phoneNumber || driver?.email || user?.email}</Text>
          <Text style={styles.driverVerified}>
            <Ionicons name="checkmark-circle-outline" size={11} color={colors.green} /> Approved vehicle access
            {rating !== null && rating !== undefined ? <Text> · <Text style={styles.driverStar}>★</Text> {rating.toFixed(1)}</Text> : null}
          </Text>
        </View>
      </View>

      <Section title="Vehicle">
        {registeredVehicle ? <AccountRow icon="car-outline" label={`Registered: ${[registeredVehicle.make, registeredVehicle.colour].filter(Boolean).join(" · ") || "Vehicle"}`} detail={registeredVehicle.plate} /> : null}
        <AccountRow icon="key-outline" label={vehicleName} detail={vehicle?.vehicleNumber || ""} last={!vehicle} />
        {vehicle ? <AccountRow icon="camera-outline" label="Assigned vehicle photos" detail={`${photoCount} uploaded`} last /> : null}
      </Section>

      <Section title="Driving">
        {/* Car-hire drivers are paid by the car owner from escrow, so they have no wallet or ride history. */}
        {profile?.hireDriver ? (
          <AccountRow icon="person-outline" label="Car owner" detail={profile.owner?.name || ""} onPress={profile.owner?.phone ? () => void Linking.openURL(`tel:${profile.owner?.phone}`) : undefined} />
        ) : (
          <>
            <AccountRow icon="wallet-outline" label="Wallet" detail={money(wallet?.driverWallet?.balance || 0)} onPress={() => router.push("/(tabs)/wallet")} />
            <AccountRow icon="navigate-outline" label="Trip history" onPress={() => router.push("/(tabs)/history")} />
          </>
        )}
        <AccountRow icon="shield-checkmark-outline" label="Documents" detail={profile?.documents?.vehiclePhotoUrl === "" && !profile.hireDriver ? "Vehicle photo missing" : profile?.documents?.licenseUrl || driver?.driversLicenseUrl ? "Uploaded" : "Not uploaded"} onPress={() => router.push("/documents")} last />
      </Section>

      <Section title="Account">
        <AccountRow icon="person-outline" label="Personal information" onPress={() => router.push("/personal-info")} last />
      </Section>

      <Section title="Support">
        <AccountRow icon="call-outline" label="Help centre" onPress={() => void Linking.openURL("https://wa.me/2347078344409")} />
        <AccountRow icon="chatbubble-outline" label="Contact Airgo" onPress={() => void Linking.openURL("mailto:support@airgo.ng")} last />
      </Section>

      <Text style={styles.accountSectionTitle}>Notifications</Text>
      <View style={styles.accountGroup}>
        {notificationLabels.map(([key, label]) => (
          <View key={key} style={[styles.accountRow, styles.accountRowDivider]}>
            <Ionicons name="notification-outline" size={16} color={colors.muted} />
            <Text style={styles.accountRowLabel}>{label}</Text>
            {updatingPreference === key ? <ActivityIndicator color={colors.navy} size="small" /> : (
              <Switch
                onValueChange={(value) => void updatePreference(key, value)}
                thumbColor={colors.white}
                trackColor={{ false: "#d6d6d2", true: colors.navy }}
                value={preferences[key] === true}
              />
            )}
          </View>
        ))}
        <AccountRow icon="notification-outline" label={testingPush ? "Sending a test…" : "Send a test notification"} onPress={testingPush ? undefined : () => void testPush()} last />
      </View>

      <Pressable onPress={async () => { await logout(); router.replace("/auth"); }}>
        <Text style={styles.signOut}>Sign out</Text>
      </Pressable>
    </ScrollView>
  );
}

function Section({ children, title }: { children: React.ReactNode; title: string }) {
  return <View><Text style={styles.accountSectionTitle}>{title}</Text><View style={styles.accountGroup}>{children}</View></View>;
}

function AccountRow({ detail, icon, label, last = false, onPress }: { detail?: string; icon: string; label: string; last?: boolean; onPress?: () => void }) {
  const content = (
    <>
      <Ionicons name={icon} size={16} color={colors.muted} />
      <Text numberOfLines={1} style={styles.accountRowLabel}>{label}</Text>
      {detail ? <Text numberOfLines={1} style={[styles.accountRowDetail, local.detail]}>{detail}</Text> : null}
      {onPress ? <Ionicons name="chevron-forward" size={16} color={colors.muted} /> : null}
    </>
  );
  const rowStyle = [styles.accountRow, !last && styles.accountRowDivider];
  return onPress ? <Pressable onPress={onPress} style={rowStyle}>{content}</Pressable> : <View style={rowStyle}>{content}</View>;
}

const local = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background },
  loadingText: { marginTop: 12, color: colors.muted },
  error: { flexDirection: "row", alignItems: "center", gap: 8, marginHorizontal: 32, marginTop: 18, padding: 12, borderRadius: 12, backgroundColor: "#fff1f0" },
  errorText: { flex: 1, color: "#b42318", fontSize: 13 },
  avatar: { alignItems: "center", justifyContent: "center", backgroundColor: colors.navy },
  initials: { color: colors.white, fontWeight: "700" },
  driverCopy: { flex: 1 },
  detail: { maxWidth: "40%" },
});

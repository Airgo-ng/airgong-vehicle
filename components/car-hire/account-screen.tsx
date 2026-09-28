import { useCallback, useState } from "react";
import { useFocusEffect, useRouter } from "expo-router";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useAuth } from "../../context/auth-context";
import { getCarHireDashboard } from "../../lib/car-hire-api";
import { Ionicons } from "../../lib/icons";
import { colors, styles } from "../theme";

export function PartnerAccountScreen() {
  const router = useRouter();
  const { logout, token, user } = useAuth();
  const [carCount, setCarCount] = useState<number>();
  const [error, setError] = useState("");
  useFocusEffect(useCallback(() => {
    if (!token || !user) return;
    void getCarHireDashboard(token, user)
      .then((dashboard) => setCarCount(dashboard.cars.length))
      .catch((reason) => setError(reason instanceof Error ? reason.message : "Could not load account details."));
  }, [token, user]));

  return <View style={styles.partnerAccountPage}><ScrollView contentContainerStyle={styles.partnerAccountContent}>
    <Text style={styles.partnerAccountTitle}>Account</Text>
    <View style={styles.partnerProfileCard}><View style={styles.partnerAvatar} /><View style={{ flex: 1 }}><Text style={styles.partnerName}>{user?.name || "Airgo partner"}</Text><Text style={styles.partnerEmail}>{user?.email || ""}</Text><Text style={styles.partnerVerified}>{user?.isApproved ? "Verified partner" : "Approval pending"}</Text></View></View>
    {error ? <Text style={local.error}>{error}</Text> : null}
    <Text style={styles.partnerSectionTitle}>Vehicle business</Text>
    <View style={styles.partnerAccountGroup}>
      <InfoRow icon="car-outline" label="Cars registered" value={carCount === undefined ? "Loading…" : String(carCount)} />
      <View style={styles.partnerDivider} />
      <InfoRow icon="briefcase-outline" label="Business type" value={user?.partnerType === "car" ? "Car hire" : user?.partnerType || "Vehicle partner"} />
      <View style={styles.partnerDivider} />
      <InfoRow icon="mail-outline" label="Email" value={user?.email || "Not provided"} />
      <View style={styles.partnerDivider} />
      <InfoRow icon="call-outline" label="Phone" value={user?.phone || "Not provided"} />
    </View>
    <TouchableOpacity accessibilityRole="button" style={styles.partnerSignOut} onPress={async () => { await logout(); router.replace("/auth"); }}><Text style={styles.partnerSignOutText}>Sign out</Text></TouchableOpacity>
  </ScrollView></View>;
}
function InfoRow({ icon, label, value }: { icon: string; label: string; value: string }) { return <View style={styles.partnerAccountRow}><Ionicons name={icon} size={20} color={colors.muted} /><Text style={styles.partnerAccountLabel}>{label}</Text><View><Text style={styles.partnerAccountDetail}>{value}</Text></View></View>; }
const local = StyleSheet.create({ error: { marginTop: 12, color: "#b42318" } });
export default PartnerAccountScreen;

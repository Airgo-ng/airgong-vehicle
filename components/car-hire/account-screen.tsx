import { useCallback, useEffect, useState } from "react";
import { useFocusEffect, useRouter } from "expo-router";
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useAuth } from "../../context/auth-context";
import { getCarHireDashboard } from "../../lib/car-hire-api";
import { apiRequest } from "../../lib/api-client";
import { driverApi } from "../../lib/driver-api";
import { mediaUrl } from "../../lib/media-url";
import { pickProfilePhoto } from "../../lib/profile-photo";
import { Ionicons } from "../../lib/icons";
import { DriverAvatar } from "../driver-avatar";
import { colors, styles } from "../theme";

export function PartnerAccountScreen() {
  const router = useRouter();
  const { logout, token, user } = useAuth();
  const [carCount, setCarCount] = useState<number>();
  const [error, setError] = useState("");
  const [photo, setPhoto] = useState("");
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState("");

  // Car owners don't use the driver profile screen, so their photo is changed here.
  useEffect(() => {
    if (!token || !user?.id) return;
    apiRequest<{ user?: { profileImageUrl?: string } }>(`auth/profile/${encodeURIComponent(user.id)}`, { token })
      .then((response) => setPhoto(mediaUrl(response.user?.profileImageUrl)))
      .catch(() => undefined);
  }, [token, user?.id]);

  const changePhoto = async () => {
    if (!token || !user?.id || uploading) return;
    setError(""); setNotice("");
    try {
      const picked = await pickProfilePhoto();
      if (!picked) return;
      setUploading(true);
      const response = await driverApi.updateProfile(token, user.id, { profileImage: picked.dataUrl });
      setPhoto(mediaUrl(response.user?.profileImageUrl) || picked.uri);
      setNotice("Your profile photo has been updated.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not update your photo.");
    } finally {
      setUploading(false);
    }
  };
  useFocusEffect(useCallback(() => {
    if (!token || !user) return;
    void getCarHireDashboard(token, user)
      .then((dashboard) => setCarCount(dashboard.cars.length))
      .catch((reason) => setError(reason instanceof Error ? reason.message : "Could not load account details."));
  }, [token, user]));

  return <View style={styles.partnerAccountPage}><ScrollView contentContainerStyle={styles.partnerAccountContent}>
    <Text style={styles.partnerAccountTitle}>Account</Text>
    <View style={styles.partnerProfileCard}>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="Change profile photo" disabled={uploading} onPress={() => void changePhoto()}>
        <DriverAvatar name={user?.name} photo={photo} style={styles.partnerAvatar} textStyle={local.initial} />
        <View style={local.badge}>{uploading ? <ActivityIndicator color={colors.white} size="small" /> : <Ionicons name="camera-outline" size={14} color={colors.white} />}</View>
      </TouchableOpacity>
      <View style={{ flex: 1 }}><Text style={styles.partnerName}>{user?.name || "Airgo partner"}</Text><Text style={styles.partnerEmail}>{user?.email || ""}</Text><Text style={styles.partnerVerified}>{user?.isApproved ? "Verified partner" : "Approval pending"}</Text></View></View>
    {error ? <Text style={local.error}>{error}</Text> : null}
    {notice ? <Text style={local.notice}>{notice}</Text> : null}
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
const local = StyleSheet.create({
  error: { marginTop: 12, color: "#b42318" },
  notice: { marginTop: 12, color: colors.green },
  initial: { color: colors.navy, fontSize: 26, fontWeight: "600" },
  badge: {
    position: "absolute", right: -2, bottom: -2, width: 26, height: 26, alignItems: "center", justifyContent: "center",
    borderRadius: 13, borderWidth: 2, borderColor: colors.white, backgroundColor: colors.navy,
  },
});
export default PartnerAccountScreen;

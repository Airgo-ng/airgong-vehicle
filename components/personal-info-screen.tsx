import * as ImagePicker from "expo-image-picker";
import { useEffect, useState } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "../context/auth-context";
import { driverApi } from "../lib/driver-api";
import { FormField, FormNote, FormPage } from "./driver-form-ui";
import { colors } from "./theme";

export function PersonalInfoScreen() {
  const router = useRouter();
  const { token, user } = useAuth();
  const [driverId, setDriverId] = useState("");
  const [email, setEmail] = useState(user?.email || "");
  const [name, setName] = useState(user?.name || "");
  const [phone, setPhone] = useState("");
  const [bankName, setBankName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [accountName, setAccountName] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [newPhoto, setNewPhoto] = useState<{ uri: string; dataUrl: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ tone: "error" | "success"; text: string } | null>(null);

  useEffect(() => {
    if (!token) return;
    driverApi.profile(token).then(({ driver }) => {
      setDriverId(driver._id); setEmail(driver.email || ""); setName(driver.name || "");
      setPhone(driver.phoneNumber || ""); setBankName(driver.bankName || "");
      setAccountNumber(driver.accountNumber || ""); setAccountName(driver.accountName || "");
      setPhotoUrl(driver.profileImageUrl || "");
    }).catch((reason) => setMessage({ tone: "error", text: reason instanceof Error ? reason.message : "Could not load your details." }));
  }, [token]);

  // Customers see this photo on bids and during the trip, so they know who is coming.
  const pickPhoto = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) return setMessage({ tone: "error", text: "Allow photo access in Settings to add your photo." });
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: true, aspect: [1, 1], quality: 0.6, base64: true });
      const asset = result.canceled ? null : result.assets[0];
      if (!asset?.base64) return;
      if (asset.base64.length > 4_000_000) return setMessage({ tone: "error", text: "That photo is too large. Choose a smaller one." });
      setNewPhoto({ uri: asset.uri, dataUrl: `data:${asset.mimeType || "image/jpeg"};base64,${asset.base64}` });
      setMessage(null);
    } catch {
      setMessage({ tone: "error", text: "Could not open your photos." });
    }
  };

  const save = async () => {
    if (!token || !driverId) return;
    const digits = phone.replace(/\D/g, "");
    if (!name.trim()) return setMessage({ tone: "error", text: "Enter your full name." });
    if (digits.length < 10 || digits.length > 15) return setMessage({ tone: "error", text: "Enter a valid phone number." });
    if (accountNumber && !/^\d{10}$/.test(accountNumber)) return setMessage({ tone: "error", text: "Account number must be 10 digits." });
    setSaving(true); setMessage(null);
    try {
      await driverApi.updateProfile(token, driverId, {
        name: name.trim(), phoneNumber: phone.trim(), bankName: bankName.trim(), accountNumber, accountName: accountName.trim(),
        ...(newPhoto ? { profileImage: newPhoto.dataUrl } : {}),
      }).then((response) => {
        if (response.user?.profileImageUrl) setPhotoUrl(response.user.profileImageUrl);
        setNewPhoto(null);
      });
      setMessage({ tone: "success", text: "Your details have been saved." });
    } catch (reason) {
      setMessage({ tone: "error", text: reason instanceof Error ? reason.message : "Could not save your details." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <FormPage title="Personal information" onBack={() => router.back()} action={() => void save()} actionLabel="Save changes" busy={saving} disabled={!driverId}>
      <View style={local.photoRow}>
        {newPhoto?.uri || photoUrl ? (
          <Image source={{ uri: newPhoto?.uri || photoUrl }} style={local.photo} accessibilityLabel="Your profile photo" />
        ) : (
          <View style={[local.photo, local.photoEmpty]}><Text style={local.initial}>{(name || "?").charAt(0).toUpperCase()}</Text></View>
        )}
        <View style={local.photoCopy}>
          <Pressable accessibilityRole="button" onPress={() => void pickPhoto()}>
            <Text style={local.photoLink}>{photoUrl || newPhoto ? "Change photo" : "Add your photo"}</Text>
          </Pressable>
          <Text style={local.photoHint}>Customers see this when you bid and when you arrive. Use a clear photo of your face.</Text>
        </View>
      </View>
      <FormField label="FULL NAME" value={name} onChangeText={setName} autoCapitalize="words" />
      <FormField label="PHONE NUMBER" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
      <FormField label="EMAIL" value={email} editable={false} />
      <FormNote>Your email is how you sign in. Contact Airgo support to change it.</FormNote>
      <FormField label="BANK NAME" value={bankName} onChangeText={setBankName} placeholder="e.g. Access Bank" />
      <FormField label="ACCOUNT NUMBER" value={accountNumber} onChangeText={(value) => setAccountNumber(value.replace(/\D/g, "").slice(0, 10))} keyboardType="number-pad" />
      <FormField label="ACCOUNT NAME" value={accountName} onChangeText={setAccountName} autoCapitalize="words" />
      {message ? <FormNote tone={message.tone}>{message.text}</FormNote> : null}
    </FormPage>
  );
}

const local = StyleSheet.create({
  photoRow: { flexDirection: "row", alignItems: "center", gap: 16 },
  photo: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.line },
  photoEmpty: { alignItems: "center", justifyContent: "center" },
  initial: { color: colors.ink, fontSize: 26, fontWeight: "600" },
  photoCopy: { flex: 1, gap: 4 },
  photoLink: { color: colors.navy, fontSize: 16, fontWeight: "600" },
  photoHint: { color: colors.muted, fontSize: 13, lineHeight: 18 },
});

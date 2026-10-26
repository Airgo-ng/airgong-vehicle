import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "../context/auth-context";
import { pickDocumentDataUrl } from "../lib/document-data-url";
import { pickVehiclePhoto } from "../lib/profile-photo";
import { driverApi, type DriverDocuments } from "../lib/driver-api";
import { Ionicons } from "../lib/icons";
import { FormField, FormNote, FormPage } from "./driver-form-ui";
import { colors } from "./theme";

type Picked = { license?: string; identity?: string; vehicle?: string };

export function DocumentsScreen() {
  const router = useRouter();
  const { token } = useAuth();
  const [documents, setDocuments] = useState<DriverDocuments | null>(null);
  const [licenseNumber, setLicenseNumber] = useState("");
  const [picked, setPicked] = useState<Picked>({});
  const [saving, setSaving] = useState(false);
  // Drivers employed by a car-hire owner drive the owner's car, so they add no vehicle photo of their own.
  const [ownVehicle, setOwnVehicle] = useState(false);
  const [message, setMessage] = useState<{ tone: "error" | "success"; text: string } | null>(null);

  useEffect(() => {
    if (!token) return;
    driverApi.profile(token).then((profile) => {
      const docs = profile.documents || { licenseNumber: "", licenseUrl: profile.driver.driversLicenseUrl || "", identityUrl: "" };
      setDocuments(docs); setLicenseNumber(docs.licenseNumber); setOwnVehicle(!profile.hireDriver);
    }).catch((reason) => setMessage({ tone: "error", text: reason instanceof Error ? reason.message : "Could not load your documents." }));
  }, [token]);

  const choose = async (kind: keyof Picked) => {
    try {
      const dataUrl = await pickDocumentDataUrl();
      if (dataUrl) setPicked((current) => ({ ...current, [kind]: dataUrl }));
    } catch (reason) {
      setMessage({ tone: "error", text: reason instanceof Error ? reason.message : "Could not read that file." });
    }
  };

  const chooseVehicle = async () => {
    try {
      const photo = await pickVehiclePhoto();
      if (photo) setPicked((current) => ({ ...current, vehicle: photo.dataUrl }));
    } catch (reason) {
      setMessage({ tone: "error", text: reason instanceof Error ? reason.message : "Could not read that photo." });
    }
  };

  const changed = Boolean(picked.license || picked.identity || picked.vehicle || (documents && licenseNumber !== documents.licenseNumber));
  const save = async () => {
    if (!token || !changed) return;
    setSaving(true); setMessage(null);
    try {
      const result = await driverApi.updateDocuments(token, {
        licenseDataUrl: picked.license, identityDataUrl: picked.identity, vehiclePhotoDataUrl: picked.vehicle, licenseNumber: licenseNumber.trim(),
      });
      setDocuments(result.documents); setPicked({});
      setMessage({ tone: "success", text: "Documents updated. Airgo may review them again." });
    } catch (reason) {
      setMessage({ tone: "error", text: reason instanceof Error ? reason.message : "Could not upload your documents." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <FormPage title="Documents" onBack={() => router.back()} action={() => void save()} actionLabel="Save documents" busy={saving} disabled={!changed}>
      <FormField label="DRIVER'S LICENCE NUMBER" value={licenseNumber} onChangeText={setLicenseNumber} autoCapitalize="characters" />
      <DocumentRow title="Driver's licence" uploaded={Boolean(documents?.licenseUrl)} replaced={Boolean(picked.license)} onPick={() => void choose("license")} />
      <DocumentRow title="Valid ID (NIN, passport or voter's card)" uploaded={Boolean(documents?.identityUrl)} replaced={Boolean(picked.identity)} onPick={() => void choose("identity")} />
      {ownVehicle ? <DocumentRow title="Photo of your bike or car (number plate showing)" uploaded={Boolean(documents?.vehiclePhotoUrl)} replaced={Boolean(picked.vehicle)} onPick={() => void chooseVehicle()} /> : null}
      <FormNote>JPEG, PNG or PDF, up to 8 MB each.{ownVehicle ? " Airgo checks the vehicle photo; customers only see your face photo." : ""}</FormNote>
      {message ? <FormNote tone={message.tone}>{message.text}</FormNote> : null}
    </FormPage>
  );
}

function DocumentRow({ title, uploaded, replaced, onPick }: { title: string; uploaded: boolean; replaced: boolean; onPick: () => void }) {
  const status = replaced ? "New file ready to save" : uploaded ? "Uploaded" : "Not uploaded";
  return (
    <View style={styles.row}>
      <Ionicons name={uploaded || replaced ? "checkmark-circle-outline" : "document-text-outline"} size={22} color={uploaded || replaced ? colors.green : colors.muted} />
      <View style={styles.copy}>
        <Text style={styles.title}>{title}</Text>
        <Text style={[styles.status, (uploaded || replaced) && styles.ok]}>{status}</Text>
      </View>
      <Pressable accessibilityRole="button" onPress={onPick} style={styles.pick}>
        <Text style={styles.pickText}>{uploaded || replaced ? "Replace" : "Upload"}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 14, backgroundColor: colors.white },
  copy: { flex: 1 },
  title: { color: colors.ink, fontSize: 15 },
  status: { marginTop: 4, color: colors.muted, fontSize: 12 },
  ok: { color: colors.green },
  pick: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 10, borderWidth: 1, borderColor: colors.navy },
  pickText: { color: colors.navy, fontSize: 14, fontWeight: "600" },
});

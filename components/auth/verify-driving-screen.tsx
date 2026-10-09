import { useRouter } from "expo-router";
import { useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../../context/auth-context";
import { pickDocumentDataUrl } from "../../lib/document-data-url";
import { Ionicons } from "../../lib/icons";
import { pickProfilePhoto } from "../../lib/profile-photo";

const VALID_ID = "Valid ID";
const DRIVERS_LICENCE = "Driver’s licence";

export function VerifyDrivingScreen() {
  const router = useRouter();
  const { registration, updateRegistration } = useAuth();
  const [error, setError] = useState("");
  const idUploaded = Boolean(registration.documents[VALID_ID]);
  const licenceUploaded = Boolean(registration.documents[DRIVERS_LICENCE]);
  const photoAdded = Boolean(registration.photo);
  const canSubmit = photoAdded && idUploaded && licenceUploaded;

  // Customers see this photo when the driver bids and when they arrive.
  const pickPhoto = async () => {
    setError("");
    try {
      const photo = await pickProfilePhoto();
      if (photo) updateRegistration({ photo: photo.dataUrl });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not open your photos.");
    }
  };

  const pickDocument = async (title: string) => {
    setError("");
    try {
      const dataUrl = await pickDocumentDataUrl();
      if (!dataUrl) return;
      updateRegistration({
        documents: { ...registration.documents, [title]: dataUrl },
      });
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Could not read that document.",
      );
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
        <Pressable
          accessibilityLabel="Go back"
          accessibilityRole="button"
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={29} color="#202020" />
        </Pressable>
        <View style={styles.progress} accessibilityLabel="Step 3 of 4">
          {[0, 1, 2, 3].map((step) => (
            <View
              key={step}
              style={[styles.progressItem, step < 3 && styles.progressActive]}
            />
          ))}
        </View>
        <Text style={styles.title}>Verify your driving</Text>
        <Text style={styles.subtitle}>
          Airgo checks every driver before you can take trips. Add your photo, ID and licence.
        </Text>
        <View style={styles.cards}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={photoAdded ? "Change your photo" : "Add your photo"}
            onPress={() => void pickPhoto()}
            style={[styles.documentCard, photoAdded && styles.uploadedDocument]}
          >
            {photoAdded ? (
              <Image source={{ uri: registration.photo }} style={styles.photo} accessibilityLabel="Your photo" />
            ) : (
              <View style={[styles.documentBox, styles.photo]}>
                <Ionicons name="person-outline" size={20} color="#73736f" />
              </View>
            )}
            <View style={styles.documentCopy}>
              <Text style={styles.cardTitle}>Your photo</Text>
              <Text style={photoAdded ? styles.uploadedText : styles.cardSubtitle}>
                {photoAdded ? "Added. Tap to change" : "A clear photo of your face. Customers see it."}
              </Text>
            </View>
            {!photoAdded && <Text style={styles.uploadText}>Add</Text>}
          </Pressable>
          <DocumentCard
            title={VALID_ID}
            description="Government-issued photo ID"
            icon="card-outline"
            uploaded={idUploaded}
            onPress={() => void pickDocument(VALID_ID)}
          />
          <DocumentCard
            title={DRIVERS_LICENCE}
            description="Valid and not expired"
            icon="document-text-outline"
            uploaded={licenceUploaded}
            onPress={() => void pickDocument(DRIVERS_LICENCE)}
          />
        </View>
        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
        <Pressable
          accessibilityRole="button"
          disabled={!canSubmit}
          style={[styles.submitButton, !canSubmit && styles.disabledButton]}
          onPress={() => router.push("/auth/vehicle")}
        >
          <Text style={styles.submitText}>Submit for review</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

function DocumentCard({
  title,
  description,
  icon,
  uploaded,
  onPress,
}: {
  title: string;
  description: string;
  icon: string;
  uploaded: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${uploaded ? "Replace" : "Upload"} ${title}`}
      onPress={onPress}
      style={[styles.documentCard, uploaded && styles.uploadedDocument]}
    >
      <View style={[styles.documentBox, uploaded && styles.checkBox]}>
        <Ionicons
          name={uploaded ? "checkmark-circle-outline" : icon}
          size={20}
          color={uploaded ? "#15945e" : "#73736f"}
        />
      </View>
      <View style={styles.documentCopy}>
        <Text style={styles.cardTitle}>{title}</Text>
        <Text style={uploaded ? styles.uploadedText : styles.cardSubtitle}>
          {uploaded ? "Selected for verification" : description}
        </Text>
      </View>
      {!uploaded && <Text style={styles.uploadText}>Upload</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#fff" },
  page: { flexGrow: 1, paddingHorizontal: 32, paddingTop: 32, paddingBottom: 56 },
  backButton: {
    width: 40,
    height: 42,
    justifyContent: "center",
    marginBottom: 22,
  },
  progress: { flexDirection: "row", gap: 12, marginBottom: 30 },
  progressItem: {
    flex: 1,
    height: 8,
    borderRadius: 5,
    backgroundColor: "#efefec",
  },
  progressActive: { backgroundColor: "#080891" },
  title: {
    color: "#1f1f1f",
    fontSize: 30,
    lineHeight: 38,
    fontWeight: "600",
    letterSpacing: -0.1,
  },
  subtitle: { color: "#72726e", fontSize: 16, lineHeight: 25, marginTop: 20 },
  cards: { gap: 20, marginTop: 36, marginBottom: 28 },
  photo: { width: 44, height: 44, borderRadius: 22, marginRight: 10 },
  documentCard: {
    minHeight: 70,
    borderWidth: 2,
    borderColor: "#deded9",
    borderRadius: 24,
    padding: 10,
    flexDirection: "row",
    alignItems: "center",
  },
  uploadedDocument: { borderColor: "#15945e" },
  checkBox: {
    backgroundColor: "#e8f6ef",
  },
  documentBox: {
    width: 40,
    height: 40,
    marginRight: 10,
    borderRadius: 10,
    backgroundColor: "#f7f8fa",
    alignItems: "center",
    justifyContent: "center",
  },
  documentCopy: { flex: 1 },
  cardTitle: { color: "#202020", fontSize: 18, lineHeight: 25 },
  uploadedText: { color: "#15945e", fontSize: 15, marginTop: 6 },
  cardSubtitle: { color: "#72726e", fontSize: 16, marginTop: 6 },
  uploadText: { color: "#080891", fontSize: 15, fontWeight: "600" },
  submitButton: {
    minHeight: 70,
    borderRadius: 17,
    backgroundColor: "#ffb619",
    alignItems: "center",
    justifyContent: "center",
    marginTop: "auto",
  },
  error: { color: "#b42318", fontSize: 13, marginTop: 16 },
  disabledButton: { opacity: 0.55 },
  submitText: { color: "#171717", fontSize: 20, fontWeight: "500" },
});

export default VerifyDrivingScreen;

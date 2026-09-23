import { useRouter } from "expo-router";
import * as DocumentPicker from "expo-document-picker";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "../../lib/icons";
import { useAuth } from "../../context/auth-context";

export function VerifyDrivingScreen() {
  const router = useRouter();
  const { registration, updateRegistration } = useAuth();
  const [licenceUploaded, setLicenceUploaded] = useState(false);

  const pickLicence = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: ["image/*", "application/pdf"],
    });
    if (!result.canceled) {
      const uri = result.assets[0]?.uri;
      if (!uri) return;
      setLicenceUploaded(true);
      updateRegistration({
        documents: { ...registration.documents, "Driver’s licence": uri },
      });
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.page}>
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
          Airgo checks every driver before you can take trips.
        </Text>
        <View style={styles.cards}>
          <View style={styles.uploadedCard}>
            <View style={styles.checkBox}>
              <Ionicons
                name="checkmark-circle-outline"
                size={20}
                color="#15945e"
              />
            </View>
            <View>
              <Text style={styles.cardTitle}>Valid ID</Text>
              <Text style={styles.uploadedText}>Uploaded</Text>
            </View>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={pickLicence}
            style={[
              styles.licenceCard,
              licenceUploaded && styles.uploadedLicence,
            ]}
          >
            <View
              style={[styles.documentBox, licenceUploaded && styles.checkBox]}
            >
              <Ionicons
                name={
                  licenceUploaded
                    ? "checkmark-circle-outline"
                    : "document-text-outline"
                }
                size={20}
                color={licenceUploaded ? "#15945e" : "#73736f"}
              />
            </View>
            <View style={styles.licenceCopy}>
              <Text style={styles.cardTitle}>Driver’s licence</Text>
              <Text
                style={
                  licenceUploaded ? styles.uploadedText : styles.cardSubtitle
                }
              >
                {licenceUploaded
                  ? "Selected for verification"
                  : "Valid and not expired"}
              </Text>
            </View>
            {!licenceUploaded && <Text style={styles.uploadText}>Upload</Text>}
          </Pressable>
        </View>
        <Pressable
          accessibilityRole="button"
          disabled={!licenceUploaded}
          style={[
            styles.submitButton,
            !licenceUploaded && styles.disabledButton,
          ]}
          onPress={() => router.push("/auth/vehicle")}
        >
          <Text style={styles.submitText}>Submit for review</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#fff" },
  page: { flex: 1, paddingHorizontal: 32, paddingTop: 32, paddingBottom: 56 },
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
  cards: { gap: 20, marginTop: 48 },
  uploadedCard: {
    minHeight: 70,
    borderWidth: 2,
    borderColor: "#15945e",
    borderRadius: 24,
    padding: 10,
    flexDirection: "row",
    alignItems: "center",
  },
  licenceCard: {
    minHeight: 70,
    borderWidth: 2,
    borderColor: "#deded9",
    borderRadius: 24,
    padding: 10,
    flexDirection: "row",
    alignItems: "center",
  },
  uploadedLicence: { borderColor: "#15945e" },
  checkBox: {
    width: 40,
    height: 40,
    marginRight: 10,
    borderRadius: 10,
    backgroundColor: "#e8f6ef",
    alignItems: "center",
    justifyContent: "center",
  },
  documentBox: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: "#f7f8fa",
    alignItems: "center",
    justifyContent: "center",
  },
  licenceCopy: { flex: 1 },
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
  disabledButton: { opacity: 0.55 },
  submitText: { color: "#171717", fontSize: 20, fontWeight: "500" },
});

export default VerifyDrivingScreen;

import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, SafeAreaView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "../../lib/icons";

type DocumentItem = { title: string; description: string; icon: string };

const documents: DocumentItem[] = [
  {
    title: "Vehicle registration",
    description: "Proves the car is yours",
    icon: "car-outline",
  },
  {
    title: "Roadworthiness certificate",
    description: "Current and valid",
    icon: "shield-checkmark-outline",
  },
  {
    title: "Vehicle insurance",
    description: "Must cover commercial hire with a driver",
    icon: "card-outline",
  },
  {
    title: "Driver’s licence",
    description: "For the driver you assign to this car",
    icon: "user-outline",
  },
];

export function VerifyVehiclesScreen() {
  const router = useRouter();
  const [uploaded, setUploaded] = useState<string[]>([]);

  const toggleUpload = (title: string) => {
    setUploaded((current) =>
      current.includes(title)
        ? current.filter((item) => item !== title)
        : [...current, title],
    );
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
          <Ionicons name="arrow-back" size={34} color="#202020" />
        </Pressable>
        <View style={styles.progress} accessibilityLabel="Step 3 of 3">
          {[0, 1, 2].map((step) => (
            <View
              key={step}
              style={[styles.progressItem, styles.progressActive]}
            />
          ))}
        </View>
        <Text style={styles.title}>Verify your vehicles</Text>
        <Text style={styles.subtitle}>
          Your cars are chauffeur driven, so we check both the vehicle and the
          driver.
        </Text>
        <View style={styles.cards}>
          <View style={styles.uploadedCard}>
            <View style={styles.checkBox}>
              <Ionicons
                name="checkmark-circle-outline"
                size={34}
                color="#15945e"
              />
            </View>
            <View>
              <Text style={styles.cardTitle}>Valid ID</Text>
              <Text style={styles.uploadedText}>Uploaded</Text>
            </View>
          </View>
          {documents.map((document) => {
            const isUploaded = uploaded.includes(document.title);
            return (
              <Pressable
                key={document.title}
                accessibilityRole="button"
                onPress={() => toggleUpload(document.title)}
                style={[
                  styles.documentCard,
                  isUploaded && styles.uploadedDocument,
                ]}
              >
                <View
                  style={[styles.documentBox, isUploaded && styles.checkBox]}
                >
                  <Ionicons
                    name={
                      isUploaded ? "checkmark-circle-outline" : document.icon
                    }
                    size={34}
                    color={isUploaded ? "#15945e" : "#73736f"}
                  />
                </View>
                <View style={styles.documentCopy}>
                  <Text style={styles.cardTitle}>{document.title}</Text>
                  <Text
                    style={
                      isUploaded ? styles.uploadedText : styles.cardSubtitle
                    }
                  >
                    {isUploaded ? "Uploaded" : document.description}
                  </Text>
                </View>
                {!isUploaded && <Text style={styles.uploadText}>Upload</Text>}
              </Pressable>
            );
          })}
        </View>
        <Pressable
          accessibilityRole="button"
          style={styles.submitButton}
          onPress={() => router.push("/auth/review")}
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
  progress: { flexDirection: "row", gap: 12, marginBottom: 56 },
  progressItem: {
    flex: 1,
    height: 8,
    borderRadius: 5,
    backgroundColor: "#080891",
  },
  progressActive: { backgroundColor: "#080891" },
  title: {
    color: "#1f1f1f",
    fontSize: 56,
    lineHeight: 65,
    fontWeight: "600",
    letterSpacing: -1.8,
  },
  subtitle: { color: "#72726e", fontSize: 30, lineHeight: 42, marginTop: 20 },
  cards: { gap: 20, marginTop: 48 },
  uploadedCard: {
    minHeight: 130,
    borderWidth: 2,
    borderColor: "#15945e",
    borderRadius: 24,
    padding: 20,
    flexDirection: "row",
    alignItems: "center",
  },
  documentCard: {
    minHeight: 130,
    borderWidth: 2,
    borderColor: "#deded9",
    borderRadius: 24,
    padding: 20,
    flexDirection: "row",
    alignItems: "center",
  },
  uploadedDocument: { borderColor: "#15945e" },
  checkBox: {
    width: 76,
    height: 76,
    borderRadius: 20,
    backgroundColor: "#e8f6ef",
    alignItems: "center",
    justifyContent: "center",
  },
  documentBox: {
    width: 76,
    height: 76,
    borderRadius: 20,
    backgroundColor: "#f7f8fa",
    alignItems: "center",
    justifyContent: "center",
  },
  documentCopy: { flex: 1, marginLeft: 22 },
  cardTitle: { color: "#202020", fontSize: 30, lineHeight: 36 },
  uploadedText: { color: "#15945e", fontSize: 26, marginTop: 6 },
  cardSubtitle: {
    color: "#72726e",
    fontSize: 24,
    lineHeight: 32,
    marginTop: 6,
  },
  uploadText: { color: "#080891", fontSize: 26, fontWeight: "600" },
  submitButton: {
    minHeight: 104,
    borderRadius: 17,
    backgroundColor: "#ffb619",
    alignItems: "center",
    justifyContent: "center",
    marginTop: "auto",
  },
  submitText: { color: "#171717", fontSize: 31, fontWeight: "500" },
});

export default VerifyVehiclesScreen;

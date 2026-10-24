import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../../context/auth-context";
import { pickDocumentDataUrl } from "../../lib/document-data-url";
import { chooseDocumentSource, pickDocumentPhoto, recoverPendingPick } from "../../lib/registration-picks";
import { Ionicons } from "../../lib/icons";
import { pickProfilePhoto, pickVehiclePhoto } from "../../lib/profile-photo";
import { colors } from "../theme";

const VALID_ID = "Valid ID";
const DRIVERS_LICENCE = "Driver’s licence";

export function VerifyDrivingScreen() {
  const router = useRouter();
  const { draftReady, registration, submitRegistration, updateRegistration } = useAuth();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const idUploaded = Boolean(registration.documents[VALID_ID]);
  const licenceUploaded = Boolean(registration.documents[DRIVERS_LICENCE]);

  // If Android closed the app while a photo was being chosen, add that photo now.
  const [recovered, setRecovered] = useState(false);
  useEffect(() => {
    if (!draftReady || recovered) return;
    setRecovered(true);
    void recoverPendingPick().then((picked) => {
      if (!picked) return;
      if (picked.slot === "photo") updateRegistration({ photo: picked.dataUrl });
      else if (picked.slot === "vehicle") updateRegistration({ vehiclePhoto: picked.dataUrl });
      else if (picked.slot.startsWith("doc:")) {
        updateRegistration({ documents: { ...registration.documents, [picked.slot.slice(4)]: picked.dataUrl } });
      }
    });
  }, [draftReady, recovered, registration.documents, updateRegistration]);
  const photoAdded = Boolean(registration.photo);
  const vehiclePhotoAdded = Boolean(registration.vehiclePhoto);
  const { vehicle } = registration;
  const isRider = registration.business === "dispatch";
  const vehicleWord = isRider ? "bike" : "car";
  const missing = [
    !photoAdded && "your photo",
    !idUploaded && "a valid ID",
    !licenceUploaded && "your driver’s licence",
    !vehiclePhotoAdded && `a photo of your ${vehicleWord}`,
    !vehicle.make.trim() && "the make and model",
    !vehicle.colour.trim() && "the colour",
    !vehicle.plate.trim() && "the registration number",
  ].filter((item): item is string => Boolean(item));
  const canSubmit = missing.length === 0;

  const updateVehicle = (key: keyof typeof vehicle, value: string) =>
    updateRegistration({ vehicle: { ...vehicle, [key]: value } });

  // Airgo checks the car or bike; customers only ever see the driver's own photo, and confirm the
  // vehicle's colour and type when it arrives.
  const pickVehicle = async () => {
    setError("");
    try {
      const photo = await pickVehiclePhoto();
      if (photo) updateRegistration({ vehiclePhoto: photo.dataUrl });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not open your photos.");
    }
  };

  const submit = async () => {
    setError("");
    if (!canSubmit) {
      setError(`Add ${missing.length > 1 ? `${missing.slice(0, -1).join(", ")} and ${missing[missing.length - 1]}` : missing[0]}.`);
      return;
    }
    setLoading(true);
    try {
      const result = await submitRegistration();
      router.replace({ pathname: "/auth/review", params: { role: registration.business, ...(result.needsEmailVerification ? { verify: "1" } : {}) } });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to submit your application.");
    } finally {
      setLoading(false);
    }
  };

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
      // A photo from the gallery, or a file such as a PDF. (Photos are the safer choice: some phones
      // close the app while the file manager is open.)
      const source = await chooseDocumentSource(title);
      if (!source) return;
      const dataUrl = source === "photo" ? await pickDocumentPhoto(title) : await pickDocumentDataUrl();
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
        <View style={styles.progress} accessibilityLabel="Step 3 of 3">
          {[0, 1, 2].map((step) => (
            <View
              key={step}
              style={[styles.progressItem, styles.progressActive]}
            />
          ))}
        </View>
        <Text style={styles.title}>Verify your driving</Text>
        <Text style={styles.subtitle}>
          Airgo checks every {isRider ? "rider" : "driver"} before you can take {isRider ? "deliveries" : "trips"}. Add your photo, ID, licence and {vehicleWord} details.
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
        <Text style={styles.sectionTitle}>Your {vehicleWord}</Text>
        <Text style={styles.sectionNote}>
          Only Airgo sees this. Customers see your photo, and check your {vehicleWord}’s colour and number when you arrive.
        </Text>
        <View style={styles.cards}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={vehiclePhotoAdded ? `Change the photo of your ${vehicleWord}` : `Add a photo of your ${vehicleWord}`}
            onPress={() => void pickVehicle()}
            style={[styles.documentCard, vehiclePhotoAdded && styles.uploadedDocument]}
          >
            {vehiclePhotoAdded ? (
              <Image source={{ uri: registration.vehiclePhoto }} style={styles.vehiclePhoto} accessibilityLabel={`Your ${vehicleWord}`} />
            ) : (
              <View style={styles.documentBox}>
                <Ionicons name={isRider ? "motorbike-outline" : "car-outline"} size={20} color="#73736f" />
              </View>
            )}
            <View style={styles.documentCopy}>
              <Text style={styles.cardTitle}>{isRider ? "Bike photo" : "Car photo"}</Text>
              <Text style={vehiclePhotoAdded ? styles.uploadedText : styles.cardSubtitle}>
                {vehiclePhotoAdded ? "Added. Tap to change" : `The whole ${vehicleWord}, with the number plate showing`}
              </Text>
            </View>
            {!vehiclePhotoAdded && <Text style={styles.uploadText}>Add</Text>}
          </Pressable>
        </View>
        <View style={styles.fields}>
          <Field
            label="MAKE AND MODEL"
            placeholder={isRider ? "e.g. Bajaj Boxer" : "e.g. Toyota Corolla"}
            value={vehicle.make}
            onChangeText={(value) => updateVehicle("make", value)}
          />
          <Field
            label="COLOUR"
            placeholder={isRider ? "e.g. Red" : "e.g. Silver"}
            value={vehicle.colour}
            onChangeText={(value) => updateVehicle("colour", value)}
          />
          <Field
            label="REGISTRATION (PLATE) NUMBER"
            placeholder="e.g. ABC 123 DE"
            value={vehicle.plate}
            onChangeText={(value) => updateVehicle("plate", value.toUpperCase())}
            autoCapitalize="characters"
          />
        </View>
        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: !canSubmit || loading, busy: loading }}
          disabled={loading}
          style={[styles.submitButton, (!canSubmit || loading) && styles.disabledButton]}
          onPress={() => void submit()}
        >
          <Text style={styles.submitText}>{loading ? "Submitting…" : "Submit for review"}</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

function Field({
  label,
  ...props
}: { label: string } & React.ComponentProps<typeof TextInput>) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        {...props}
        placeholderTextColor={colors.placeholder}
        style={styles.input}
      />
    </View>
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
  cards: { gap: 20, marginTop: 24, marginBottom: 28 },
  photo: { width: 44, height: 44, borderRadius: 22, marginRight: 10 },
  vehiclePhoto: { width: 56, height: 42, borderRadius: 8, marginRight: 10 },
  sectionTitle: { color: "#1f1f1f", fontSize: 22, fontWeight: "600", marginTop: 4 },
  sectionNote: { color: "#72726e", fontSize: 14, lineHeight: 20, marginTop: 6 },
  fields: { gap: 22, marginBottom: 28 },
  field: { gap: 10 },
  label: { color: "#8b8b86", fontSize: 14, fontWeight: "500" },
  input: {
    height: 56,
    borderWidth: 2,
    borderColor: "#deded9",
    borderRadius: 18,
    paddingHorizontal: 20,
    color: "#202020",
    fontSize: 16,
  },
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

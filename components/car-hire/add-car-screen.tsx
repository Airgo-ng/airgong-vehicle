import { useMemo, useState } from "react";
import * as ImagePicker from "expo-image-picker";
import { Image } from "react-native";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "../../lib/icons";
import { addCar, type HireCar } from "../../lib/car-hire-api";
import { colors, styles } from "../theme";

type FormValues = {
  name: string;
  category: string;
  seats: string;
  features: string;
  plateNumber: string;
  location: string;
  chargeType: "Per day" | "Per trip";
  driverName: string;
  driverPhone: string;
  driverEmail: string;
};
const initialValues: FormValues = {
  name: "",
  category: "SUV",
  seats: "",
  features: "",
  plateNumber: "",
  location: "",
  chargeType: "Per day",
  driverName: "",
  driverPhone: "",
  driverEmail: "",
};
const categories = ["Economy", "Family", "SUV", "Luxury", "Bus"];

export function AddCarScreen({
  onBack,
  onSaved,
}: {
  onBack: () => void;
  onSaved: (car: HireCar) => void;
}) {
  const [values, setValues] = useState(initialValues);
  const [photos, setPhotos] = useState<string[]>([]);
  const [coverPhoto, setCoverPhoto] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [pickerError, setPickerError] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const update = (key: keyof FormValues, value: string) =>
    setValues((current) => ({ ...current, [key]: value }));
  const canSave = useMemo(
    () =>
      values.name.trim() &&
      values.seats.trim() &&
      values.plateNumber.trim() &&
      values.location.trim() &&
      values.driverName.trim() &&
      values.driverPhone.trim() &&
      values.driverEmail.trim() &&
      photos.length >= 5 &&
      confirmed,
    [values, photos.length, confirmed],
  );
  const pickPhotos = async () => {
    setPickerError("");
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setPickerError("Allow photo access in Settings to add car photos.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsMultipleSelection: true,
      selectionLimit: 5 - photos.length,
      quality: 0.85,
    });
    if (!result.canceled) {
      const selected = result.assets.map((asset) => asset.uri).filter(Boolean);
      setPhotos((current) => {
        const next = [...current, ...selected].slice(0, 5);
        setCoverPhoto((currentCover) =>
          currentCover && next.includes(currentCover)
            ? currentCover
            : (next[0] ?? null),
        );
        return next;
      });
    }
  };

  const chooseCover = (uri: string) => {
    setCoverPhoto(uri);
    setPhotos((current) => [uri, ...current.filter((photo) => photo !== uri)]);
  };

  const save = async () => {
    if (!canSave) {
      setError(
        "Complete all required fields, add 5 photos, and confirm the photo standards.",
      );
      return;
    }
    setSaving(true);
    const car: Omit<HireCar, "id"> = {
      name: values.name.trim(),
      type: values.category,
      seats: Number(values.seats),
      status: "available",
      photoCount: photos.length,
      coverPhoto,
    };
    await addCar(car);
    onSaved({ ...car, id: `car-${Date.now()}` });
    setSaving(false);
  };
  const field = (
    label: string,
    key: keyof FormValues,
    placeholder: string,
    keyboardType: "default" | "numeric" | "email-address" = "default",
  ) => (
    <View style={styles.hireFormField}>
      <Text style={styles.hireFieldLabel}>{label}</Text>
      <TextInput
        value={values[key]}
        onChangeText={(text) => update(key, text)}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        keyboardType={keyboardType}
        style={styles.hireTextInput}
      />
    </View>
  );
  return (
    <KeyboardAvoidingView
      style={styles.hireDetailPage}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <View style={styles.hireFormHeader}>
        <TouchableOpacity onPress={onBack} accessibilityLabel="Go back">
          <Ionicons name="arrow-back" size={29} color={colors.ink} />
        </TouchableOpacity>
        <Text style={styles.hireFormTitle}>Add a car</Text>
      </View>
      <ScrollView
        contentContainerStyle={styles.hireFormContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.hireStandards}>
          <Text style={styles.hireStandardsTitle}>ⓘ Photo standards</Text>
          <Text style={styles.hireStandardsText}>
            • At least 5 clear, well lit photos
          </Text>
          <Text style={styles.hireStandardsText}>
            • No watermarks or text over the image
          </Text>
          <Text style={styles.hireStandardsText}>
            • Cars with poor photos are suspended
          </Text>
        </View>
        <View style={styles.hirePhotosHeader}>
          <Text style={styles.hireFormSectionTitle}>Photos</Text>
          <Text style={styles.hirePhotoCount}>
            {photos.length} of 5 minimum
          </Text>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.hirePhotoRow}
          style={styles.hirePhotoScroller}
        >
          {photos.map((uri) => (
            <View key={uri} style={styles.hirePhotoSlot}>
              <Image
                source={{ uri }}
                style={{ width: "100%", height: "100%", borderRadius: 12 }}
              />
              <TouchableOpacity
                onPress={() => chooseCover(uri)}
                accessibilityRole="button"
                accessibilityLabel={
                  coverPhoto === uri
                    ? "Selected cover photo"
                    : "Use this as cover photo"
                }
                style={[
                  styles.hireCoverBadge,
                  coverPhoto === uri && styles.hireCoverBadgeSelected,
                ]}
              >
                <Text style={styles.hireCoverBadgeText}>
                  {coverPhoto === uri ? "COVER" : "Use as cover"}
                </Text>
              </TouchableOpacity>
            </View>
          ))}
          {photos.length < 5 && (
            <TouchableOpacity
              style={styles.hireAddPhoto}
              onPress={pickPhotos}
              accessibilityLabel="Add car photos"
            >
              <Ionicons name="camera-outline" size={20} color={colors.navy} />
              <Text style={styles.hireAddPhotoText}>Add photo</Text>
            </TouchableOpacity>
          )}
        </ScrollView>
        <Text style={styles.hireHelper}>
          Tap Add photo to select up to 5 images. The first photo is the cover
          guests see first.
        </Text>
        {pickerError ? (
          <Text style={styles.hireFormError}>{pickerError}</Text>
        ) : null}
        <Text style={styles.hireFormSectionTitle}>Car information</Text>
        {field("NAME", "name", "e.g. Mercedes-Benz G-Class")}
        {field("SEATS", "seats", "e.g. 4", "numeric")}
        {field("FEATURES", "features", "e.g. AC, WiFi, Bluetooth")}
        {field("PLATE NUMBER", "plateNumber", "e.g. ABJ-888-GW")}
        {field("LOCATION", "location", "e.g. Maitama, Abuja")}
        <Text style={styles.hireFieldLabel}>CATEGORY</Text>
        <View style={styles.hireChoiceRow}>
          {categories.map((category) => (
            <TouchableOpacity
              key={category}
              onPress={() => update("category", category)}
              style={[
                styles.hireChoice,
                values.category === category && styles.hireChoiceSelected,
              ]}
            >
              <Text
                style={[
                  styles.hireChoiceText,
                  values.category === category && styles.hireChoiceSelectedText,
                ]}
              >
                {category}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={styles.hireFieldLabel}>CHARGED</Text>
        <View style={styles.hireChoiceRow}>
          {(["Per day", "Per trip"] as const).map((choice) => (
            <TouchableOpacity
              key={choice}
              onPress={() =>
                setValues((current) => ({ ...current, chargeType: choice }))
              }
              style={[
                styles.hireChargeChoice,
                values.chargeType === choice && styles.hireChoiceSelected,
              ]}
            >
              <Text style={styles.hireChoiceSelectedText}>{choice}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <View style={styles.hireCommission}>
          <Text>
            Airgo takes 11% of whichever price the customer books. On ₦25,000
            you receive ₦22,250.
          </Text>
        </View>
        <Text style={styles.hireFormSectionTitle}>Assign a driver</Text>
        <Text style={styles.hireHelper}>
          Every hire comes with a driver. This person gets their own Airgo login
          for trips in this car.
        </Text>
        {field("DRIVER NAME", "driverName", "Full name")}
        {field("DRIVER PHONE", "driverPhone", "0803 123 4567", "numeric")}
        {field(
          "DRIVER EMAIL",
          "driverEmail",
          "driver@email.com",
          "email-address",
        )}
        <TouchableOpacity
          style={styles.hireConfirm}
          onPress={() => setConfirmed((value) => !value)}
        >
          <View
            style={[
              styles.hireCheckbox,
              confirmed && styles.hireCheckboxChecked,
            ]}
          >
            {confirmed && <Text style={styles.hireCheck}>✓</Text>}
          </View>
          <Text style={styles.hireConfirmText}>
            I confirm these photos meet Airgo standards. I understand the car
            may be suspended if watermarks or low quality images are found.
          </Text>
        </TouchableOpacity>
        {error ? <Text style={styles.hireFormError}>{error}</Text> : null}
      </ScrollView>
      <View style={styles.hireSaveBar}>
        <TouchableOpacity
          style={[styles.hireSaveButton, !canSave && styles.hireSaveDisabled]}
          onPress={save}
          disabled={saving}
        >
          <Text style={styles.hireSaveText}>
            {saving ? "Saving..." : "Save car"}
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

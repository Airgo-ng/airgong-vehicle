import * as ImagePicker from "expo-image-picker";

export type PickedPhoto = { uri: string; dataUrl: string };

const MAX_BASE64_LENGTH = 6_500_000; // about 5 MB of image

/**
 * Lets the driver choose a clear, square photo of their face from their gallery.
 * Returns null if they cancel; throws an Error with a message to show otherwise.
 */
export async function pickProfilePhoto(): Promise<PickedPhoto | null> {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) throw new Error("Allow photo access in Settings to add your photo.");
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"], allowsEditing: true, aspect: [1, 1], quality: 0.5, base64: true,
  });
  const asset = result.canceled ? null : result.assets[0];
  if (!asset) return null;
  if (!asset.base64) throw new Error("That photo could not be read. Choose another one.");
  const base64 = asset.base64.replace(/\s+/g, "");
  if (base64.length > MAX_BASE64_LENGTH) throw new Error("That photo is too large. Choose a smaller one.");
  const mimeType = asset.mimeType && asset.mimeType.startsWith("image/") ? asset.mimeType : "image/jpeg";
  return { uri: asset.uri, dataUrl: `data:${mimeType};base64,${base64}` };
}

/**
 * Lets a driver or rider choose a photo of their car or bike from their gallery, for Airgo's checks.
 * Returns null if they cancel; throws an Error with a message to show otherwise.
 */
export async function pickVehiclePhoto(): Promise<PickedPhoto | null> {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) throw new Error("Allow photo access in Settings to add your vehicle photo.");
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"], allowsEditing: true, aspect: [4, 3], quality: 0.5, base64: true,
  });
  const asset = result.canceled ? null : result.assets[0];
  if (!asset) return null;
  if (!asset.base64) throw new Error("That photo could not be read. Choose another one.");
  const base64 = asset.base64.replace(/\s+/g, "");
  if (base64.length > MAX_BASE64_LENGTH) throw new Error("That photo is too large. Choose a smaller one.");
  const mimeType = asset.mimeType && asset.mimeType.startsWith("image/") ? asset.mimeType : "image/jpeg";
  return { uri: asset.uri, dataUrl: `data:${mimeType};base64,${base64}` };
}

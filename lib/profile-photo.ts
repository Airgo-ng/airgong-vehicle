import * as ImagePicker from "expo-image-picker";
import { markPendingPick } from "./registration-draft";
import { shrinkPhoto } from "./shrink-photo";

export type PickedPhoto = { uri: string; dataUrl: string };

const MAX_BASE64_LENGTH = 6_500_000; // about 5 MB of image

/**
 * Lets the driver choose a clear, square photo of their face from their gallery.
 * Returns null if they cancel; throws an Error with a message to show otherwise.
 */
export async function pickProfilePhoto(): Promise<PickedPhoto | null> {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) throw new Error("Allow photo access in Settings to add your photo.");
  // Remembered in case Android closes the app while the gallery is open (see recoverPendingPick).
  markPendingPick("photo");
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"], allowsEditing: true, aspect: [1, 1], quality: 0.5, base64: true,
  }).finally(() => markPendingPick(null));
  const asset = result.canceled ? null : result.assets[0];
  if (!asset) return null;
  // A face photo only needs to be clear on a phone screen; keep it small so sign-up uploads quickly.
  const smaller = await shrinkPhoto(asset.uri, 1080).catch(() => null);
  if (smaller) return { uri: asset.uri, dataUrl: smaller };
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
  // Remembered in case Android closes the app while the gallery is open (see recoverPendingPick).
  markPendingPick("vehicle");
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"], allowsEditing: true, aspect: [4, 3], quality: 0.5, base64: true,
  }).finally(() => markPendingPick(null));
  const asset = result.canceled ? null : result.assets[0];
  if (!asset) return null;
  const smaller = await shrinkPhoto(asset.uri, 1600).catch(() => null);
  if (smaller) return { uri: asset.uri, dataUrl: smaller };
  if (!asset.base64) throw new Error("That photo could not be read. Choose another one.");
  const base64 = asset.base64.replace(/\s+/g, "");
  if (base64.length > MAX_BASE64_LENGTH) throw new Error("That photo is too large. Choose a smaller one.");
  const mimeType = asset.mimeType && asset.mimeType.startsWith("image/") ? asset.mimeType : "image/jpeg";
  return { uri: asset.uri, dataUrl: `data:${mimeType};base64,${base64}` };
}

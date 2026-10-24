import * as ImagePicker from "expo-image-picker";
import { Alert } from "react-native";
import { markPendingPick, takePendingPick } from "./registration-draft";
import { shrinkPhoto } from "./shrink-photo";

/** Largest side, in pixels, for each kind of sign-up photo. */
const SIDES = { photo: 1080, vehicle: 1600, doc: 1600 } as const;
const sideFor = (slot: string) => (slot === "photo" ? SIDES.photo : slot === "vehicle" ? SIDES.vehicle : SIDES.doc);

/** Asks whether to add a document from the photo gallery or as a file (e.g. a PDF). */
export function chooseDocumentSource(title: string): Promise<"photo" | "file" | null> {
  return new Promise((resolve) => {
    Alert.alert(
      `Add your ${title.toLowerCase()}`,
      "Choose a photo of it from your gallery, or a file such as a PDF.",
      [
        { text: "Cancel", style: "cancel", onPress: () => resolve(null) },
        { text: "PDF or file", onPress: () => resolve("file") },
        { text: "Photo", onPress: () => resolve("photo") },
      ],
      { cancelable: true, onDismiss: () => resolve(null) },
    );
  });
}

async function photoDataUrl(asset: ImagePicker.ImagePickerAsset, slot: string) {
  const smaller = await shrinkPhoto(asset.uri, sideFor(slot)).catch(() => null);
  if (smaller) return smaller;
  if (!asset.base64) throw new Error("That photo could not be read. Choose another one.");
  const mimeType = asset.mimeType && asset.mimeType.startsWith("image/") ? asset.mimeType : "image/jpeg";
  return `data:${mimeType};base64,${asset.base64.replace(/\s+/g, "")}`;
}

/** A document (ID, licence…) chosen from the photo gallery, made smaller for upload. */
export async function pickDocumentPhoto(title: string): Promise<string | null> {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) throw new Error("Allow photo access in Settings to add your documents.");
  const slot = `doc:${title}`;
  markPendingPick(slot);
  try {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.8, base64: false });
    const asset = result.canceled ? null : result.assets[0];
    return asset ? await photoDataUrl(asset, slot) : null;
  } finally {
    markPendingPick(null);
  }
}

/**
 * If Android closed Airgo Drive while the person was choosing a photo, collects the photo they chose
 * once the app is open again. Returns which slot it was for ("photo", "vehicle" or "doc:<title>").
 */
export async function recoverPendingPick(): Promise<{ slot: string; dataUrl: string; uri: string } | null> {
  const slot = await takePendingPick();
  if (!slot) return null;
  try {
    const result = await ImagePicker.getPendingResultAsync();
    if (!result || !("assets" in result) || result.canceled || !result.assets?.[0]) return null;
    const asset = result.assets[0];
    return { slot, dataUrl: await photoDataUrl(asset, slot), uri: asset.uri };
  } catch {
    return null;
  }
}

export { markPendingPick };

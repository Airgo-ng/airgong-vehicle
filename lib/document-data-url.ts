import * as DocumentPicker from "expo-document-picker";
import { File } from "expo-file-system";
import { Platform } from "react-native";

const MAX_DOCUMENT_BYTES = 8 * 1024 * 1024;
const PICKER_MIME_TYPES = ["image/*", "application/pdf"];
const supportedMimeTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
  "application/pdf",
]);

type DocumentMetadata = { name: string; mimeType?: string | null; size?: number | null };

function documentMimeType(document: DocumentMetadata) {
  const reported = document.mimeType?.toLowerCase();
  if (reported === "image/jpg") return "image/jpeg";
  if (reported && supportedMimeTypes.has(reported)) return reported;

  const name = document.name.toLowerCase();
  if (name.endsWith(".jpg") || name.endsWith(".jpeg")) return "image/jpeg";
  if (name.endsWith(".png")) return "image/png";
  if (name.endsWith(".webp")) return "image/webp";
  if (name.endsWith(".heic")) return "image/heic";
  if (name.endsWith(".heif")) return "image/heif";
  if (name.endsWith(".pdf")) return "application/pdf";
  throw new Error("Choose a JPEG, PNG, WebP, HEIC, or PDF document.");
}

function validateSize(size?: number | null) {
  if (size && size > MAX_DOCUMENT_BYTES) {
    throw new Error("Each document must be 8 MB or smaller.");
  }
}

export async function pickDocumentDataUrl(): Promise<string | null> {
  if (Platform.OS === "web") {
    const result = await DocumentPicker.getDocumentAsync({
      type: PICKER_MIME_TYPES,
      base64: true,
    });
    if (result.canceled) return null;
    const asset = result.assets[0];
    if (!asset) throw new Error("No document was selected.");
    validateSize(asset.size);
    if (!asset.base64) throw new Error("The selected document could not be read.");
    const mimeType = documentMimeType(asset);
    return asset.base64.startsWith("data:")
      ? asset.base64
      : `data:${mimeType};base64,${asset.base64}`;
  }

  const result = await File.pickFileAsync({ mimeTypes: PICKER_MIME_TYPES });
  if (result.canceled) return null;
  const file = result.result;
  validateSize(file.size);
  const mimeType = documentMimeType({
    name: file.name,
    mimeType: file.type,
    size: file.size,
  });
  const base64 = await file.base64();
  return `data:${mimeType};base64,${base64}`;
}

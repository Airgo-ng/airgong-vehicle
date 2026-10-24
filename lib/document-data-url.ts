import * as DocumentPicker from "expo-document-picker";
import { File } from "expo-file-system";
import { Platform } from "react-native";
import { shrinkPhoto } from "./shrink-photo";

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

  // The system document picker copies the file into the app's cache, which we can always read.
  // (File.pickFileAsync did not open reliably on Android, so the Upload buttons did nothing.)
  const result = await DocumentPicker.getDocumentAsync({
    type: PICKER_MIME_TYPES,
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (result.canceled) return null;
  const asset = result.assets[0];
  if (!asset) throw new Error("No document was selected.");
  const mimeType = documentMimeType(asset);
  // Photos of documents are made smaller before they are sent (see shrinkPhoto). PDFs go as they are.
  if (mimeType.startsWith("image/")) {
    const smaller = await shrinkPhoto(asset.uri).catch(() => null);
    if (smaller) return smaller;
  }
  validateSize(asset.size);
  const base64 = await new File(asset.uri).base64();
  if (!base64) throw new Error("The selected document could not be read.");
  return `data:${mimeType};base64,${base64}`;
}

import type { DocumentPickerAsset } from "expo-document-picker";
import { readAsStringAsync } from "expo-file-system/legacy";

const MAX_DOCUMENT_BYTES = 3 * 1024 * 1024;
const supportedMimeTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]);

function documentMimeType(asset: DocumentPickerAsset) {
  const reported = asset.mimeType?.toLowerCase();
  if (reported === "image/jpg") return "image/jpeg";
  if (reported && supportedMimeTypes.has(reported)) return reported;

  const name = asset.name.toLowerCase();
  if (name.endsWith(".jpg") || name.endsWith(".jpeg")) return "image/jpeg";
  if (name.endsWith(".png")) return "image/png";
  if (name.endsWith(".webp")) return "image/webp";
  if (name.endsWith(".pdf")) return "application/pdf";
  throw new Error("Choose a JPEG, PNG, WebP, or PDF document.");
}

export async function documentDataUrl(asset: DocumentPickerAsset) {
  if (asset.size && asset.size > MAX_DOCUMENT_BYTES) {
    throw new Error("Each document must be 3 MB or smaller.");
  }
  const mimeType = documentMimeType(asset);
  const base64 = await readAsStringAsync(asset.uri, { encoding: "base64" });
  return `data:${mimeType};base64,${base64}`;
}

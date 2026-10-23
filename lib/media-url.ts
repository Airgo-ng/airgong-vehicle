import { API_URL } from "./env";

/**
 * Photos are normally full https links. When the server could not reach its file storage it saves
 * the file itself and returns a path such as /uploads/x.jpg; images need the full address for that.
 */
export function mediaUrl(url?: string | null) {
  if (!url) return "";
  if (/^(https?:|data:|file:|content:)/i.test(url)) return url;
  try {
    return new URL(url.replace(/^\/+/, ""), `${new URL(API_URL).origin}/`).toString();
  } catch {
    return url;
  }
}

/**
 * A profile photo sized for an avatar. Photos stored on Cloudinary are asked for as a small square JPEG
 * centred on the face: it loads quickly, and phones that cannot show some formats (e.g. HEIC photos
 * from iPhones) get a JPEG they can display.
 */
export function faceUrl(url?: string | null, size = 256) {
  const full = mediaUrl(url);
  const marker = "/image/upload/";
  if (!/^https:\/\/res\.cloudinary\.com\//i.test(full) || !full.includes(marker)) return full;
  const [base, rest] = full.split(marker);
  // Already transformed (e.g. "c_fill,w_200/v123/…"): leave it as it is.
  if (/^[a-z]_[^/]*\//i.test(rest)) return full;
  return `${base}${marker}c_fill,g_face,w_${size},h_${size},f_jpg,q_auto/${rest}`;
}

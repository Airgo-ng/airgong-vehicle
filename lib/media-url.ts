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

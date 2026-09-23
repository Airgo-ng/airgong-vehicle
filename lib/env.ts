import Constants from "expo-constants";
import { Platform } from "react-native";

function resolveApiUrl(configuredUrl: string) {
  const normalized = configuredUrl.endsWith("/")
    ? configuredUrl
    : `${configuredUrl}/`;
  if (!__DEV__ || Platform.OS === "web") return normalized;

  try {
    const url = new URL(normalized);
    if (url.hostname !== "localhost" && url.hostname !== "127.0.0.1") {
      return normalized;
    }

    const hostUri =
      Constants.expoConfig?.hostUri || Constants.expoGoConfig?.debuggerHost;
    if (!hostUri) return normalized;

    const packagerHost = new URL(
      hostUri.includes("://") ? hostUri : `http://${hostUri}`,
    ).hostname;
    if (/^(10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)/.test(packagerHost)) {
      url.hostname = packagerHost;
    } else if (
      Platform.OS === "android" &&
      (packagerHost === "localhost" || packagerHost === "127.0.0.1")
    ) {
      url.hostname = "10.0.2.2";
    }
    return url.toString();
  } catch {
    return normalized;
  }
}

export const API_URL = resolveApiUrl(
  process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:5000/api/",
);

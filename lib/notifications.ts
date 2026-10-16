import * as Notifications from "expo-notifications";
import * as SecureStore from "expo-secure-store";
import Constants, { ExecutionEnvironment } from "expo-constants";
import { Platform } from "react-native";
import { apiRequest } from "./api-client";

const TOKEN_KEY = "airgo-vehicle-push-token";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

async function configureAndroidChannels() {
  if (Platform.OS !== "android") return;
  const channels = [
    ["airgo-urgent-alerts", "Urgent AirGo updates", Notifications.AndroidImportance.MAX],
    ["rides", "Ride updates", Notifications.AndroidImportance.HIGH],
    ["deliveries", "Delivery updates", Notifications.AndroidImportance.HIGH],
    ["bookings", "Booking updates", Notifications.AndroidImportance.HIGH],
    ["default", "General updates", Notifications.AndroidImportance.DEFAULT],
  ] as const;
  await Promise.all(channels.map(([id, name, importance]) =>
    Notifications.setNotificationChannelAsync(id, {
      name,
      importance,
      sound: "default",
      vibrationPattern: [0, 250, 250, 250],
    }),
  ));
}

async function removeToken(token: string, authToken: string) {
  const query = new URLSearchParams({ app: "vehicle", token });
  await apiRequest("user/push-tokens?" + query.toString(), {
    method: "DELETE",
    token: authToken,
  });
}

/** Registers this phone for notifications. Returns what happened, for the account screen's test button. */
export async function registerVehiclePushToken(authToken: string): Promise<string> {
  if (Platform.OS !== "android" && Platform.OS !== "ios") return "Notifications only work in the phone app.";
  if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient) return "Notifications don't work in Expo Go. Use the installed Airgo Drive app.";
  try {
    await configureAndroidChannels();
    const currentPermission = await Notifications.getPermissionsAsync();
    const permission = currentPermission.status === "granted"
      ? currentPermission
      : await Notifications.requestPermissionsAsync();
    if (permission.status !== "granted") return "Notifications are turned off for Airgo Drive. Turn them on in your phone's Settings > Apps > Airgo Drive > Notifications.";

    const provider: "fcm" | "expo" = Platform.OS === "android" ? "fcm" : "expo";
    let nextToken: string;
    if (provider === "fcm") {
      nextToken = (await Notifications.getDevicePushTokenAsync()).data;
    } else {
      const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
      if (!projectId) return "This build has no notification project set up.";
      nextToken = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
    }

    const previousToken = await SecureStore.getItemAsync(TOKEN_KEY);
    if (previousToken && previousToken !== nextToken) {
      await removeToken(previousToken, authToken).catch(() => undefined);
    }
    await apiRequest("user/push-tokens", {
      method: "POST",
      token: authToken,
      body: { app: "vehicle", platform: Platform.OS, provider, token: nextToken },
    });
    await SecureStore.setItemAsync(TOKEN_KEY, nextToken);
    return "registered";
  } catch (error) {
    console.warn("Could not register vehicle push notifications:", error);
    return `This phone could not be registered for notifications: ${error instanceof Error ? error.message : String(error)}`;
  }
}

type PushTestResult = { delivered: boolean; message: string; firebaseReady: boolean; results?: { ok: boolean; error?: string }[] };

/** Registers this phone again, then asks Airgo to send it a test notification. Returns a message to show. */
export async function sendTestNotification(authToken: string) {
  const registered = await registerVehiclePushToken(authToken);
  if (registered !== "registered") return registered;
  const result = await apiRequest<PushTestResult>("user/push-test", { method: "POST", token: authToken, body: { app: "vehicle" } });
  if (result.delivered) return "Test notification sent. It should appear in a few seconds.";
  const reason = result.results?.find((item) => !item.ok)?.error;
  return reason ? `${result.message} (${reason})` : result.message;
}

export async function unregisterVehiclePushToken(authToken: string | null) {
  const token = await SecureStore.getItemAsync(TOKEN_KEY).catch(() => null);
  if (token && authToken) await removeToken(token, authToken).catch(() => undefined);
  await SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => undefined);
  await Notifications.unregisterForNotificationsAsync().catch(() => undefined);
}

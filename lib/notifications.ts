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

export async function registerVehiclePushToken(authToken: string) {
  if (Platform.OS !== "android" && Platform.OS !== "ios") return;
  if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient) return;
  try {
    await configureAndroidChannels();
    const currentPermission = await Notifications.getPermissionsAsync();
    const permission = currentPermission.status === "granted"
      ? currentPermission
      : await Notifications.requestPermissionsAsync();
    if (permission.status !== "granted") return;

    const provider: "fcm" | "expo" = Platform.OS === "android" ? "fcm" : "expo";
    let nextToken: string;
    if (provider === "fcm") {
      nextToken = (await Notifications.getDevicePushTokenAsync()).data;
    } else {
      const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
      if (!projectId) return;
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
  } catch (error) {
    console.warn("Could not register vehicle push notifications:", error);
  }
}

export async function unregisterVehiclePushToken(authToken: string | null) {
  const token = await SecureStore.getItemAsync(TOKEN_KEY).catch(() => null);
  if (token && authToken) await removeToken(token, authToken).catch(() => undefined);
  await SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => undefined);
  await Notifications.unregisterForNotificationsAsync().catch(() => undefined);
}

import * as Notifications from "expo-notifications";
import { router } from "expo-router";
import { type PropsWithChildren, useEffect, useRef } from "react";
import { useAuth } from "../context/auth-context";
import { openUpdateFromNotification } from "./app-update/app-update-prompt";
import { showIncomingCall } from "../lib/calls-api";
import { registerVehiclePushToken } from "../lib/notifications";

type NotificationData = Record<string, unknown>;

function stringValue(value: unknown) {
  return typeof value === "string" ? value : "";
}

function openNotification(data: NotificationData, role?: string) {
  const type = stringValue(data.type);
  if (openUpdateFromNotification(data)) return;
  if (type === "incoming_call" && stringValue(data.callId)) {
    showIncomingCall(stringValue(data.callId));
    return;
  }
  if (type === "chat_message" && stringValue(data.bookingId)) {
    router.push({ pathname: "/trip-chat", params: { bookingId: stringValue(data.bookingId) } });
    return;
  }
  if (role === "partner" || stringValue(data.click_action) === "/partner") {
    router.push("/car-hire/requests");
    return;
  }
  if (["client_counter", "client_rejected"].includes(type)) {
    router.push("/(tabs)");
    return;
  }
  if ([
    "client_accepted",
    "driver_selected",
    "driver_accepted",
    "payment_secured",
    "booking_cancelled",
    "trip_started",
    "trip_completed",
    "chat_message",
    "missed_call",
  ].includes(type)) {
    router.push("/(tabs)/active-trip");
    return;
  }
  router.push("/(tabs)");
}

export function NotificationProvider({ children }: PropsWithChildren) {
  const { status, token, user } = useAuth();
  const handledResponse = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (status !== "authenticated" || !token) return;
    void registerVehiclePushToken(token);
  }, [status, token]);

  useEffect(() => {
    const respond = (response: Notifications.NotificationResponse | null) => {
      if (!response) return;
      const id = response.notification.request.identifier;
      if (handledResponse.current === id) return;
      // "Update available" works signed in or out; everything else needs a signed-in driver.
      if (stringValue(response.notification.request.content.data?.type) === "app_update") {
        handledResponse.current = id;
        openUpdateFromNotification(response.notification.request.content.data ?? {});
        return;
      }
      if (status !== "authenticated") return;
      handledResponse.current = id;
      openNotification(response.notification.request.content.data ?? {}, user?.role);
    };
    const listener = Notifications.addNotificationResponseReceivedListener(respond);
    // A call that comes in while the app is open goes straight to the call screen.
    const received = Notifications.addNotificationReceivedListener((notification) => {
      const data = notification.request.content.data ?? {};
      if (status === "authenticated" && stringValue(data.type) === "incoming_call") showIncomingCall(stringValue(data.callId));
    });
    void Notifications.getLastNotificationResponseAsync().then(respond).catch(() => undefined);
    return () => {
      listener.remove();
      received.remove();
    };
  }, [status, user?.role]);

  return children;
}

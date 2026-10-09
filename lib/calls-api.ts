import { router } from "expo-router";
import { useEffect, useRef } from "react";
import { AppState } from "react-native";
import { apiRequest } from "./api-client";
import type { VoiceJoinDetails } from "./voice-channel";

export type CallStatus = "ringing" | "active" | "declined" | "missed" | "cancelled" | "ended";

export type AirgoCall = {
  id: string;
  bookingId: string;
  status: CallStatus;
  isCaller: boolean;
  otherName: string;
  createdAt: string;
  answeredAt: string | null;
  endedAt: string | null;
  ringTimeoutMs: number;
};

type CallWithAudio = { call: AirgoCall; agora: VoiceJoinDetails };
const path = (callId: string, action = "") => `calls/${encodeURIComponent(callId)}${action ? `/${action}` : ""}`;

export const callsApi = {
  start: (token: string, bookingId: string) => apiRequest<CallWithAudio>("calls", { method: "POST", token, body: { bookingId } }),
  get: (token: string, callId: string) => apiRequest<{ call: AirgoCall }>(path(callId), { token }),
  incoming: (token: string) => apiRequest<{ call: AirgoCall | null }>("calls/incoming", { token }),
  accept: (token: string, callId: string) => apiRequest<CallWithAudio>(path(callId, "accept"), { method: "POST", token }),
  decline: (token: string, callId: string) => apiRequest<{ call: AirgoCall }>(path(callId, "decline"), { method: "POST", token }),
  end: (token: string, callId: string) => apiRequest<{ call: AirgoCall }>(path(callId, "end"), { method: "POST", token }),
};

/** Opens the in-app call screen and rings the customer on this booking. */
export function startCall(bookingId: string, name?: string) {
  if (!bookingId) return;
  router.push({ pathname: "/call", params: { bookingId, name: name ?? "" } });
}

let openCallId = "";
/** Remembers which call is on screen so pushes and polling don't open it twice. */
export function setOpenCall(callId: string) {
  openCallId = callId;
}

export function showIncomingCall(callId: string) {
  if (!callId || callId === openCallId) return;
  openCallId = callId;
  router.push({ pathname: "/call", params: { callId } });
}

/** While a trip is open, checks every few seconds for the customer calling (backup for missed pushes). */
export function useIncomingCallWatcher(token: string | null | undefined, enabled = true) {
  const seen = useRef(new Set<string>());
  useEffect(() => {
    if (!token || !enabled) return;
    let stopped = false;
    const check = async () => {
      if (AppState.currentState !== "active") return;
      try {
        const { call } = await callsApi.incoming(token);
        if (stopped || !call || seen.current.has(call.id)) return;
        seen.current.add(call.id);
        showIncomingCall(call.id);
      } catch {
        // Try again on the next tick.
      }
    };
    void check();
    const timer = setInterval(() => void check(), 5000);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [enabled, token]);
}

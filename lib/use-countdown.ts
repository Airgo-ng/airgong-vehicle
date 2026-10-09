import { useEffect, useState } from "react";

/** Customers have this long to answer a driver's bid or counter-offer before it cancels itself. */
export const CUSTOMER_REPLY_WINDOW_MS = 10 * 60 * 1000;

/** Seconds left until `deadline` (ms since epoch), ticking every second; null without a deadline. */
export function useSecondsLeft(deadline: number | null) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (deadline === null) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [deadline]);
  if (deadline === null) return null;
  return Math.max(0, Math.round((deadline - now) / 1000));
}

export function formatCountdown(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, "0")}`;
}

/** When a price sent at `sentAt` stops waiting for the customer. */
export function replyDeadline(sentAt?: string | null) {
  const sent = sentAt ? new Date(sentAt).getTime() : NaN;
  return Number.isFinite(sent) ? sent + CUSTOMER_REPLY_WINDOW_MS : null;
}

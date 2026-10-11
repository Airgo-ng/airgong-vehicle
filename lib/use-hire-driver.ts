import { useEffect, useState } from "react";
import { useAuth } from "../context/auth-context";
import { driverApi } from "./driver-api";

// Car hire is escrow-paid like stays: the owner's driver has no wallet, no request distance and no
// ride requests. Whether this driver is one is asked once per sign-in and remembered.
const known = new Map<string, boolean>();

export function useHireDriver() {
  const { token, user } = useAuth();
  const key = token && user?.role === "driver" ? `${user.id}:${token.slice(-12)}` : "";
  const [hireDriver, setHireDriver] = useState<boolean | null>(() => (key && known.has(key) ? known.get(key)! : key ? null : false));

  useEffect(() => {
    if (!key || !token) {
      setHireDriver(false);
      return;
    }
    if (known.has(key)) {
      setHireDriver(known.get(key)!);
      return;
    }
    let active = true;
    driverApi.profile(token)
      .then((profile) => {
        known.set(key, profile.hireDriver === true);
        if (active) setHireDriver(profile.hireDriver === true);
      })
      // If the check fails, fall back to the normal driver screens rather than blocking the app.
      .catch(() => { if (active) setHireDriver(false); });
    return () => { active = false; };
  }, [key, token]);

  return { hireDriver, loading: hireDriver === null };
}

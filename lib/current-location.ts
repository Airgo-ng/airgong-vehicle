import * as Location from "expo-location";

export type Coordinates = { latitude: number; longitude: number };

/** Something the driver can act on (shown on the home screen). */
export class LocationError extends Error {}

// A position the phone found this recently is good enough for matching nearby requests.
const RECENT_FIX_MS = 2 * 60_000;

function withTimeout<T>(promise: Promise<T>, ms: number) {
  return new Promise<T | null>((resolve, reject) => {
    const timer = setTimeout(() => resolve(null), ms);
    promise.then(
      (value) => { clearTimeout(timer); resolve(value); },
      (error) => { clearTimeout(timer); reject(error); },
    );
  });
}

/**
 * The phone's position, without ever waiting forever. Some Android phones never answer a fresh
 * high-accuracy fix indoors or with weak GPS, which used to leave the home screen stuck before it could
 * load ride requests. Now: a fresh fix if it comes within a few seconds, else the last position the phone
 * knew.
 */
export async function currentCoordinates(): Promise<Coordinates> {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (permission.status !== Location.PermissionStatus.GRANTED) {
    throw new LocationError("Precise location is required to show nearby ride requests.");
  }
  const recent = await Location.getLastKnownPositionAsync({ maxAge: RECENT_FIX_MS }).catch(() => null);
  const fresh = await withTimeout(
    Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
    recent ? 5_000 : 12_000,
  ).catch(() => null);
  const position = fresh ?? recent ?? await Location.getLastKnownPositionAsync().catch(() => null);
  if (!position) {
    throw new LocationError("We could not find your location. Check that location is on and you have GPS signal.");
  }
  return { latitude: position.coords.latitude, longitude: position.coords.longitude };
}

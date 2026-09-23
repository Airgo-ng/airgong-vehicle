export type Coordinate = [longitude: number, latitude: number];

export type DrivingRoute = {
  coordinates: Coordinate[];
  distanceMeters: number;
  durationSeconds: number;
  instructions: string[];
};

type DirectionsResponse = {
  code?: string;
  message?: string;
  routes?: Array<{
    distance: number;
    duration: number;
    geometry: { coordinates: Coordinate[]; type: "LineString" };
    legs?: Array<{
      steps?: Array<{ maneuver?: { instruction?: string } }>;
    }>;
  }>;
};

export const MAPBOX_ACCESS_TOKEN =
  process.env.EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN?.trim() || "";

export async function drivingRoute(
  origin: Coordinate,
  destination: Coordinate,
): Promise<DrivingRoute> {
  if (!MAPBOX_ACCESS_TOKEN) {
    throw new Error("Mapbox is not configured. Add EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN to .env.");
  }

  const coordinates = `${origin[0]},${origin[1]};${destination[0]},${destination[1]}`;
  const query = new URLSearchParams({
    access_token: MAPBOX_ACCESS_TOKEN,
    alternatives: "false",
    geometries: "geojson",
    overview: "full",
    steps: "true",
  });
  const response = await fetch(
    `https://api.mapbox.com/directions/v5/mapbox/driving-traffic/${coordinates}?${query.toString()}`,
  );
  const payload = (await response.json()) as DirectionsResponse;
  const route = payload.routes?.[0];
  if (!response.ok || payload.code !== "Ok" || !route) {
    throw new Error(payload.message || "Mapbox could not calculate a route to the destination.");
  }

  return {
    coordinates: route.geometry.coordinates,
    distanceMeters: route.distance,
    durationSeconds: route.duration,
    instructions: (route.legs?.[0]?.steps || [])
      .map((step) => step.maneuver?.instruction?.trim())
      .filter((instruction): instruction is string => Boolean(instruction)),
  };
}

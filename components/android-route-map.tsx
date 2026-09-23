import { useCallback, useEffect, useMemo, useRef } from "react";
import { StyleSheet } from "react-native";
import { WebView } from "react-native-webview";
import { MAPBOX_ACCESS_TOKEN, type Coordinate } from "../lib/mapbox-directions";

type Props = {
  driverPosition: Coordinate | null;
  destination: Coordinate | null;
  destinationLabel: string;
  routeCoordinates: Coordinate[];
  onError: (message: string) => void;
};

const html = `<!doctype html>
<html>
<head>
  <meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <style>
    html, body, #map { width: 100%; height: 100%; margin: 0; background: #eef0ec; }
    .leaflet-control-attribution { font: 9px/1.2 sans-serif; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" onerror="window.ReactNativeWebView.postMessage('leaflet-load-error')"></script>
  <script>
    let map;
    let destinationMarker;
    let driverMarker;
    let routeLine;
    let pendingPayload;
    let lastDestination;

    window.updateAirgoMap = function (payload) {
      pendingPayload = payload;
      if (!map) return;
      const destination = payload.destination ? [payload.destination[1], payload.destination[0]] : null;
      const driver = payload.driver ? [payload.driver[1], payload.driver[0]] : null;
      const route = (payload.route || []).map(function (point) { return [point[1], point[0]]; });
      if (destination) {
        if (!destinationMarker) {
          destinationMarker = L.circleMarker(destination, {
            radius: 10, color: '#ffffff', weight: 3, fillColor: '#000080', fillOpacity: 1
          }).addTo(map).bindTooltip(payload.destinationLabel);
        } else {
          destinationMarker.setLatLng(destination);
          destinationMarker.unbindTooltip().bindTooltip(payload.destinationLabel);
        }
      } else if (destinationMarker) {
        destinationMarker.remove();
        destinationMarker = null;
      }
      if (driver) {
        if (!driverMarker) {
          driverMarker = L.circleMarker(driver, {
            radius: 9, color: '#ffffff', weight: 3, fillColor: '#ffb81c', fillOpacity: 1
          }).addTo(map).bindTooltip('Your location');
        } else driverMarker.setLatLng(driver);
      }
      if (routeLine) routeLine.remove();
      if (route.length > 1) {
        routeLine = L.polyline(route, { color: '#000080', weight: 6, opacity: 0.9 }).addTo(map);
      }
      const destinationKey = payload.destination ? payload.destination.join(',') : 'none';
      if (lastDestination !== destinationKey) {
        const points = route.length > 1 ? route : [driver, destination].filter(Boolean);
        if (points.length) map.fitBounds(L.latLngBounds(points), { paddingTopLeft: [35, 90], paddingBottomRight: [35, 300], maxZoom: 16 });
        lastDestination = destinationKey;
      }
    };

    (function boot() {
      if (!window.L) { setTimeout(boot, 100); return; }
      map = L.map('map', { zoomControl: false }).setView([10.5, 7.44], 13);
      L.tileLayer('__TILE_URL__', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://www.mapbox.com/about/maps/">Mapbox</a>'
      }).on('tileerror', function () {
        window.ReactNativeWebView.postMessage('tile-load-error');
      }).addTo(map);
      if (pendingPayload) window.updateAirgoMap(pendingPayload);
      window.ReactNativeWebView.postMessage('map-ready');
    })();
  </script>
</body>
</html>`;

export function AndroidRouteMap({ driverPosition, destination, destinationLabel, onError, routeCoordinates }: Props) {
  const webView = useRef<WebView>(null);
  const source = useMemo(() => ({
    html: html.replace(
      "__TILE_URL__",
      `https://api.mapbox.com/styles/v1/mapbox/streets-v12/tiles/256/{z}/{x}/{y}?access_token=${MAPBOX_ACCESS_TOKEN}`,
    ),
  }), []);
  const payload = useMemo(
    () => ({ driver: driverPosition, destination, destinationLabel, route: routeCoordinates }),
    [driverPosition, destination, destinationLabel, routeCoordinates],
  );
  const updateMap = useCallback(() => {
    const serialized = JSON.stringify(payload).replace(/</g, "\\u003c");
    webView.current?.injectJavaScript(`if (window.updateAirgoMap) window.updateAirgoMap(${serialized}); true;`);
  }, [payload]);

  useEffect(() => { updateMap(); }, [updateMap]);

  return (
    <WebView
      javaScriptEnabled
      mixedContentMode="never"
      onError={() => onError("The map could not load. Check your internet connection and refresh.")}
      onHttpError={() => onError("The map service returned an error. Refresh to try again.")}
      onLoadEnd={updateMap}
      onMessage={(event) => {
        if (event.nativeEvent.data === "map-ready") updateMap();
        if (event.nativeEvent.data === "leaflet-load-error") onError("The map renderer could not load. Check your internet connection.");
        if (event.nativeEvent.data === "tile-load-error") onError("Map tiles could not load. Check your internet connection.");
      }}
      originWhitelist={["*"]}
      ref={webView}
      source={source}
      style={styles.map}
    />
  );
}

const styles = StyleSheet.create({ map: { flex: 1, backgroundColor: "#eef0ec" } });

import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { WebView } from "react-native-webview";
import { Ionicons } from "@expo/vector-icons";
import { DirectionsButton } from "./ActionButtons";
import { colors, fonts, radius } from "../theme/tokens";

export interface LeafletMapViewProps {
  title: string;
  address: string;
  latitude?: number;
  longitude?: number;
  height?: number;
  showDirectionsButton?: boolean;
}

const GOOGLE_MAPS_JS_KEY = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY ?? "";

export function LeafletMapView({
  title,
  address,
  latitude,
  longitude,
  height = 190,
  showDirectionsButton = true,
}: LeafletMapViewProps) {
  const hasCoords =
    typeof latitude === "number" &&
    typeof longitude === "number" &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude);

  const mapsDestination = hasCoords
    ? `${latitude},${longitude}`
    : `${title}, ${address}`;

  if (!hasCoords || !GOOGLE_MAPS_JS_KEY) {
    return (
      <View style={styles.fallbackCard}>
        <View style={{ flexDirection: "row", gap: 8, alignItems: "flex-start" }}>
          <Ionicons name="location-outline" size={18} color={colors.primary} style={{ marginTop: 2 }} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.fallbackTitle}>{title}</Text>
            <Text style={styles.fallbackAddress}>{address}</Text>
            <Text style={styles.fallbackHint}>
              {!hasCoords
                ? "Map pin not set yet. Open in Google Maps to search this address."
                : "Google Maps preview key not set. Use Get directions to open Google Maps."}
            </Text>
          </View>
        </View>
        {showDirectionsButton ? (
          <DirectionsButton destination={mapsDestination} label="Get directions" />
        ) : null}
      </View>
    );
  }

  const escapedTitle = title.replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const html = `<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no"/>
<style>html,body,#map{height:100%;width:100%;margin:0;padding:0;}</style>
</head>
<body>
<div id="map"></div>
<script>
function initMap() {
  var center = { lat: ${latitude}, lng: ${longitude} };
  var map = new google.maps.Map(document.getElementById('map'), {
    center: center,
    zoom: 15,
    mapTypeControl: false,
    streetViewControl: false,
    fullscreenControl: false
  });
  new google.maps.Marker({ position: center, map: map, title: "${escapedTitle}" });
}
</script>
<script async defer src="https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(GOOGLE_MAPS_JS_KEY)}&language=en&region=IN&callback=initMap"></script>
</body>
</html>`;

  return (
    <View style={{ gap: 8 }}>
      <View style={[styles.mapWrap, { height }]}>
        <WebView
          originWhitelist={["*"]}
          source={{ html }}
          style={{ flex: 1 }}
          scrollEnabled={false}
          nestedScrollEnabled
        />
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <Text style={[styles.fallbackAddress, { flex: 1 }]} numberOfLines={2}>
          {address}
        </Text>
        {showDirectionsButton ? (
          <DirectionsButton destination={mapsDestination} label="Get directions" />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  mapWrap: {
    width: "100%",
    borderRadius: radius.card,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.border,
  },
  fallbackCard: {
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.canvas,
    padding: 12,
    gap: 10,
  },
  fallbackTitle: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: colors.ink,
  },
  fallbackAddress: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.muted,
  },
  fallbackHint: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.muted,
    marginTop: 2,
  },
});

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { WebView } from "react-native-webview";
import * as Location from "expo-location";
import { Ionicons } from "@expo/vector-icons";
import { apiRequest } from "../lib/api";
import { colors, fonts, radius } from "../theme/tokens";

const INDIA_LAT = 20.5937;
const INDIA_LNG = 78.9629;
const GOOGLE_MAPS_JS_KEY = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY ?? "";

function createSessionToken(): string {
  return `mob-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

interface PlaceSuggestion {
  placeId: string;
  primaryText: string;
  secondaryText: string;
  fullText: string;
}

export interface LeafletLocationPickerProps {
  latitude?: number;
  longitude?: number;
  mode?: "business" | "hospital";
  city?: string;
  defaultQuery?: string;
  onChange: (coords: {
    latitude?: number;
    longitude?: number;
    address?: string;
    city?: string;
    name?: string;
  }) => void;
}

export function LeafletLocationPicker({
  latitude,
  longitude,
  mode = "business",
  city = "",
  defaultQuery = "",
  onChange,
}: LeafletLocationPickerProps) {
  const webRef = useRef<WebView | null>(null);
  const sessionTokenRef = useRef<string>(createSessionToken());

  const [query, setQuery] = useState(defaultQuery);
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const hasCoords =
    typeof latitude === "number" &&
    typeof longitude === "number" &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude);

  // 300ms debounced Places API (New) autocomplete strictly through OUR server
  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 3) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      setSearching(true);
      setErr("");
      const res = await apiRequest<{
        ok?: boolean;
        fallback?: boolean;
        suggestions?: PlaceSuggestion[];
      }>("/api/maps/autocomplete", {
        method: "POST",
        body: {
          input: trimmed,
          sessionToken: sessionTokenRef.current,
          mode,
          city,
        },
      });
      setSearching(false);
      if (!res.ok || res.data?.fallback) {
        setSuggestions([]);
        if (res.error) setErr(res.error);
        return;
      }
      setSuggestions(Array.isArray(res.data?.suggestions) ? res.data!.suggestions! : []);
    }, 300);

    return () => clearTimeout(timer);
  }, [query, mode, city]);

  const moveWebPin = (lat: number, lng: number) => {
    webRef.current?.injectJavaScript(`window.movePinFromApp && window.movePinFromApp(${lat}, ${lng}); true;`);
  };

  const handleSelectSuggestion = async (s: PlaceSuggestion) => {
    setSuggestions([]);
    setQuery(s.fullText);
    setSearching(true);
    setErr("");
    const res = await apiRequest<{
      ok?: boolean;
      place?: {
        name?: string;
        address?: string;
        city?: string;
        latitude?: number;
        longitude?: number;
      };
    }>(
      `/api/maps/place-details?placeId=${encodeURIComponent(
        s.placeId
      )}&sessionToken=${encodeURIComponent(sessionTokenRef.current)}`
    );
    sessionTokenRef.current = createSessionToken();
    setSearching(false);
    if (!res.ok || !res.data?.place) {
      setErr(res.error ?? "Could not fetch place details.");
      return;
    }
    const p = res.data.place;
    onChange({
      name: p.name,
      address: p.address,
      city: p.city,
      latitude: p.latitude,
      longitude: p.longitude,
    });
    if (typeof p.latitude === "number" && typeof p.longitude === "number") {
      moveWebPin(p.latitude, p.longitude);
    }
    setMsg(`Pinned: ${p.name || p.address || "Selected place"}`);
  };

  const handleUseCurrentLocation = async () => {
    setLocating(true);
    setErr("");
    setMsg("");
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setErr("Location permission denied. Search or enter address manually.");
        setLocating(false);
        return;
      }
      const pos = await Location.getCurrentPositionAsync({});
      const lat = Number(pos.coords.latitude.toFixed(6));
      const lng = Number(pos.coords.longitude.toFixed(6));
      onChange({ latitude: lat, longitude: lng });
      moveWebPin(lat, lng);
      setMsg("Current location pinned.");
    } catch {
      setErr("Could not read current location.");
    } finally {
      setLocating(false);
    }
  };

  const initialHtml = useMemo(() => {
    const startLat = hasCoords ? latitude : INDIA_LAT;
    const startLng = hasCoords ? longitude : INDIA_LNG;
    const startZoom = hasCoords ? 15 : 5;
    const initMarker = hasCoords ? `setPin(${latitude}, ${longitude});` : "";
    return `<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no"/>
<style>html,body,#map{height:100%;width:100%;margin:0;padding:0;}</style>
</head>
<body>
<div id="map"></div>
<script>
var map, marker;
function setPin(lat, lng) {
  var pos = { lat: lat, lng: lng };
  if (marker) {
    marker.setPosition(pos);
  } else {
    marker = new google.maps.Marker({ position: pos, map: map, draggable: true });
    marker.addListener('dragend', function() {
      var p = marker.getPosition();
      window.ReactNativeWebView.postMessage(JSON.stringify({ lat: p.lat(), lng: p.lng() }));
    });
  }
  map.setCenter(pos);
  map.setZoom(Math.max(map.getZoom(), 15));
}
function initMap() {
  map = new google.maps.Map(document.getElementById('map'), {
    center: { lat: ${startLat}, lng: ${startLng} },
    zoom: ${startZoom},
    mapTypeControl: false,
    streetViewControl: false,
    fullscreenControl: false
  });
  ${initMarker}
  map.addListener('click', function(e) {
    setPin(e.latLng.lat(), e.latLng.lng());
    window.ReactNativeWebView.postMessage(JSON.stringify({ lat: e.latLng.lat(), lng: e.latLng.lng() }));
  });
}
window.movePinFromApp = setPin;
window.clearPinFromApp = function() {
  if (marker) { marker.setMap(null); marker = null; }
};
</script>
<script async defer src="https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(GOOGLE_MAPS_JS_KEY)}&language=en&region=IN&callback=initMap"></script>
</body>
</html>`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <View style={styles.container}>
      <View style={styles.searchRow}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={
            mode === "hospital"
              ? "Search hospital in India (min 3 letters)"
              : "Search business or address (min 3 letters)"
          }
          placeholderTextColor={colors.muted}
          style={styles.searchInput}
        />
        {searching ? (
          <ActivityIndicator size="small" color={colors.primary} style={{ paddingHorizontal: 6 }} />
        ) : null}
      </View>

      {suggestions.length > 0 ? (
        <View style={styles.suggestionsBox}>
          {suggestions.map((s) => (
            <Pressable
              key={s.placeId}
              onPress={() => handleSelectSuggestion(s)}
              style={styles.suggestionRow}
            >
              <Text style={styles.suggestionTitle}>{s.primaryText}</Text>
              {s.secondaryText ? (
                <Text style={styles.suggestionSub} numberOfLines={1}>
                  {s.secondaryText}
                </Text>
              ) : null}
            </Pressable>
          ))}
        </View>
      ) : null}

      <View style={styles.metaRow}>
        <Pressable
          onPress={handleUseCurrentLocation}
          disabled={locating}
          style={styles.locBtn}
        >
          {locating ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <Ionicons name="locate-outline" size={16} color={colors.primary} />
          )}
          <Text style={styles.locBtnText}>Use current location</Text>
        </Pressable>
        {hasCoords ? (
          <Pressable
            onPress={() => {
              onChange({ latitude: undefined, longitude: undefined });
              webRef.current?.injectJavaScript("window.clearPinFromApp && window.clearPinFromApp(); true;");
              setMsg("Pin cleared.");
            }}
            style={styles.clearBtn}
          >
            <Text style={styles.clearBtnText}>Clear</Text>
          </Pressable>
        ) : null}
      </View>

      {!GOOGLE_MAPS_JS_KEY ? (
        <View style={styles.fallbackNote}>
          <Text style={styles.fallbackText}>
            Google Maps preview key not set yet. Type the address manually — saving still works normally.
          </Text>
        </View>
      ) : (
        <View style={styles.mapWrap}>
          <WebView
            ref={webRef}
            originWhitelist={["*"]}
            source={{ html: initialHtml }}
            style={{ flex: 1 }}
            nestedScrollEnabled
            onMessage={(event) => {
              try {
                const payload = JSON.parse(event.nativeEvent.data) as {
                  lat: number;
                  lng: number;
                };
                onChange({
                  latitude: Number(payload.lat.toFixed(6)),
                  longitude: Number(payload.lng.toFixed(6)),
                });
                setMsg("Pin placed. Drag to adjust.");
                setErr("");
              } catch {
                // ignore malformed payloads
              }
            }}
          />
        </View>
      )}

      <Text style={styles.coordsText}>
        {hasCoords
          ? `Pinned: ${latitude.toFixed(5)}, ${longitude.toFixed(5)}`
          : "Map centered on India"}
      </Text>
      {msg ? <Text style={styles.msgText}>{msg}</Text> : null}
      {err ? <Text style={styles.errText}>{err}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.canvas,
    padding: 12,
    gap: 10,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 10,
  },
  searchInput: {
    flex: 1,
    minHeight: 44,
    fontFamily: fonts.regular,
    fontSize: 15,
    color: colors.ink,
  },
  suggestionsBox: {
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    overflow: "hidden",
  },
  suggestionRow: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  suggestionTitle: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: colors.ink,
  },
  suggestionSub: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.muted,
  },
  metaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
  },
  locBtn: {
    minHeight: 38,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.tintBorder,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  locBtnText: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    color: colors.primary,
  },
  clearBtn: {
    minHeight: 38,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    justifyContent: "center",
  },
  clearBtnText: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.muted,
  },
  fallbackNote: {
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: colors.saffronBorder,
    backgroundColor: colors.saffronTint,
    padding: 10,
  },
  fallbackText: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.saffronText,
  },
  mapWrap: {
    height: 220,
    width: "100%",
    borderRadius: radius.control,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.border,
  },
  coordsText: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.muted,
  },
  msgText: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.success,
  },
  errText: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.saffronText,
  },
});

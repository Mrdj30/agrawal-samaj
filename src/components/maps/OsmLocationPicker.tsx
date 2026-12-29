"use client";

import * as React from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Crosshair, Loader2, Search, X } from "lucide-react";

const MAROON_PIN = L.divIcon({
  className: "",
  html: `<div style="width:28px;height:28px;border-radius:9999px 9999px 9999px 0;background:#661D33;border:3px solid #FFFFFF;transform:rotate(-45deg);box-shadow:0 2px 6px rgba(0,0,0,0.3);"></div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 28],
});

// Akola center strictly used as initial viewport for interactive picking only (never saved as a record location!)
const INITIAL_VIEW: [number, number] = [20.7002, 77.0082];

export interface OsmLocationPickerProps {
  latitude?: number;
  longitude?: number;
  onChange: (coords: { latitude?: number; longitude?: number }) => void;
  defaultQuery?: string;
}

export function OsmLocationPicker({
  latitude,
  longitude,
  onChange,
  defaultQuery = "",
}: OsmLocationPickerProps) {
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const mapRef = React.useRef<L.Map | null>(null);
  const markerRef = React.useRef<L.Marker | null>(null);

  const [searchQuery, setSearchQuery] = React.useState(defaultQuery);
  const [searching, setSearching] = React.useState(false);
  const [locating, setLocating] = React.useState(false);
  const [statusMsg, setStatusMsg] = React.useState("");
  const [errorMsg, setErrorMsg] = React.useState("");

  const hasCoords =
    typeof latitude === "number" &&
    typeof longitude === "number" &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude);

  const placeMarker = React.useCallback(
    (lat: number, lng: number, pan = true) => {
      const map = mapRef.current;
      if (!map) return;

      if (markerRef.current) {
        markerRef.current.setLatLng([lat, lng]);
      } else {
        const marker = L.marker([lat, lng], {
          icon: MAROON_PIN,
          draggable: true,
        }).addTo(map);
        marker.on("dragend", () => {
          const pos = marker.getLatLng();
          onChange({
            latitude: Number(pos.lat.toFixed(6)),
            longitude: Number(pos.lng.toFixed(6)),
          });
          setStatusMsg("Pin moved.");
        });
        markerRef.current = marker;
      }

      if (pan) map.setView([lat, lng], Math.max(map.getZoom(), 15));
    },
    [onChange]
  );

  React.useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: hasCoords ? [latitude, longitude] : INITIAL_VIEW,
      zoom: hasCoords ? 15 : 13,
      scrollWheelZoom: false,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    map.on("click", (e: L.LeafletMouseEvent) => {
      const lat = Number(e.latlng.lat.toFixed(6));
      const lng = Number(e.latlng.lng.toFixed(6));
      onChange({ latitude: lat, longitude: lng });
      setStatusMsg("Pin placed. Drag to adjust if needed.");
      setErrorMsg("");
    });

    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    if (hasCoords) {
      placeMarker(latitude, longitude, true);
    } else if (markerRef.current && mapRef.current) {
      mapRef.current.removeLayer(markerRef.current);
      markerRef.current = null;
    }
  }, [hasCoords, latitude, longitude, placeMarker]);

  const handleSearch = async () => {
    const q = searchQuery.trim();
    if (!q) {
      setErrorMsg("Enter an address or landmark to search.");
      return;
    }
    setSearching(true);
    setErrorMsg("");
    setStatusMsg("");
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(
          q
        )}`
      );
      const data = (await res.json()) as Array<{ lat: string; lon: string; display_name: string }>;
      if (!Array.isArray(data) || data.length === 0) {
        setErrorMsg("Address not found. Try a nearby landmark or tap the map.");
      } else {
        const lat = Number(Number(data[0].lat).toFixed(6));
        const lng = Number(Number(data[0].lon).toFixed(6));
        onChange({ latitude: lat, longitude: lng });
        setStatusMsg(`Found: ${data[0].display_name.slice(0, 70)}`);
      }
    } catch {
      setErrorMsg("Search failed. You can still tap or drag a pin on the map.");
    } finally {
      setSearching(false);
    }
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setErrorMsg("Location is not supported by your browser.");
      return;
    }
    setLocating(true);
    setErrorMsg("");
    setStatusMsg("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        onChange({ latitude: lat, longitude: lng });
        setStatusMsg("Current location pinned.");
        setLocating(false);
      },
      () => {
        setErrorMsg("Location permission denied. Search or tap the map instead.");
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <div className="space-y-3 rounded-xl border border-border bg-canvas p-4">
      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleSearch();
            }
          }}
          placeholder="Search address or landmark on map"
          className="flex-1 min-h-[44px] rounded-[10px] border border-border bg-surface px-3 text-[15px] text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
        />
        <button
          type="button"
          disabled={searching}
          onClick={handleSearch}
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] border border-border bg-surface px-4 text-[14px] font-semibold text-ink hover:bg-tint disabled:opacity-60 cursor-pointer"
        >
          {searching ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Search className="h-4 w-4" aria-hidden="true" />
          )}
          Search
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={locating}
          onClick={handleUseCurrentLocation}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-primary/30 bg-surface px-3.5 text-[13px] font-semibold text-primary hover:bg-tint disabled:opacity-60 cursor-pointer"
        >
          {locating ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Crosshair className="h-4 w-4" aria-hidden="true" />
          )}
          Use my current location
        </button>
        {hasCoords ? (
          <button
            type="button"
            onClick={() => {
              onChange({ latitude: undefined, longitude: undefined });
              setStatusMsg("Pin cleared.");
            }}
            className="inline-flex min-h-[40px] items-center gap-1 rounded-full border border-border bg-surface px-3 text-[13px] font-medium text-muted hover:text-ink cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Clear pin
          </button>
        ) : null}
        <span className="text-[13px] text-muted">
          {hasCoords
            ? `Pinned: ${latitude.toFixed(5)}, ${longitude.toFixed(5)}`
            : "Tap on the map to place a pin"}
        </span>
      </div>

      <div
        ref={containerRef}
        style={{ height: 240 }}
        className="w-full overflow-hidden rounded-xl border border-border z-0"
        aria-label="Interactive OpenStreetMap location picker"
      />

      {statusMsg ? (
        <p className="text-[13px] font-medium text-success" role="status">
          {statusMsg}
        </p>
      ) : null}
      {errorMsg ? (
        <p className="text-[13px] font-medium text-primary" role="alert">
          {errorMsg}
        </p>
      ) : null}
    </div>
  );
}

"use client";

import * as React from "react";
import { Crosshair, Loader2, Search, X } from "lucide-react";
import { loadGoogleMapsScript } from "./GoogleMapView";

const INDIA_CENTER = { lat: 20.5937, lng: 78.9629 };
const INDIA_ZOOM = 5;

function createSessionToken(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `sess-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

interface PlaceSuggestion {
  placeId: string;
  primaryText: string;
  secondaryText: string;
  fullText: string;
}

export interface GoogleLocationPickerProps {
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

export function GoogleLocationPicker({
  latitude,
  longitude,
  mode = "business",
  city = "",
  defaultQuery = "",
  onChange,
}: GoogleLocationPickerProps) {
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const mapRef = React.useRef<{
    setCenter: (pos: { lat: number; lng: number }) => void;
    setZoom: (z: number) => void;
  } | null>(null);
  const markerRef = React.useRef<{
    setPosition: (pos: { lat: number; lng: number }) => void;
    setMap: (map: unknown) => void;
  } | null>(null);
  const sessionTokenRef = React.useRef<string>(createSessionToken());

  const [query, setQuery] = React.useState(defaultQuery);
  const [suggestions, setSuggestions] = React.useState<PlaceSuggestion[]>([]);
  const [searching, setSearching] = React.useState(false);
  const [locating, setLocating] = React.useState(false);
  const [mapAvailable, setMapAvailable] = React.useState<boolean | null>(null);
  const [statusMsg, setStatusMsg] = React.useState("");
  const [errorMsg, setErrorMsg] = React.useState("");

  const hasCoords =
    typeof latitude === "number" &&
    typeof longitude === "number" &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude);

  const placeMarker = React.useCallback(
    (lat: number, lng: number, pan = true) => {
      const w = window as unknown as {
        google?: {
          maps?: {
            Marker: new (opts: Record<string, unknown>) => {
              setPosition: (pos: { lat: number; lng: number }) => void;
              setMap: (map: unknown) => void;
              getPosition: () => { lat: () => number; lng: () => number } | null;
              addListener: (event: string, cb: () => void) => void;
            };
          };
        };
      };
      const map = mapRef.current;
      if (!map || !w.google?.maps) return;
      const pos = { lat, lng };
      if (markerRef.current) {
        markerRef.current.setPosition(pos);
      } else {
        const marker = new w.google.maps.Marker({
          position: pos,
          map,
          draggable: true,
        });
        marker.addListener("dragend", () => {
          const p = marker.getPosition();
          if (!p) return;
          onChange({
            latitude: Number(p.lat().toFixed(6)),
            longitude: Number(p.lng().toFixed(6)),
          });
          setStatusMsg("Pin moved.");
        });
        markerRef.current = marker;
      }
      if (pan) {
        map.setCenter(pos);
        map.setZoom(15);
      }
    },
    [onChange]
  );

  // Lazy-load Google Maps JS API (language=en, region=IN, centered on India)
  React.useEffect(() => {
    let active = true;
    loadGoogleMapsScript().then((ok) => {
      if (!active) return;
      const w = window as unknown as {
        google?: {
          maps?: {
            Map: new (el: HTMLElement, opts: Record<string, unknown>) => {
              setCenter: (pos: { lat: number; lng: number }) => void;
              setZoom: (z: number) => void;
              addListener: (
                event: string,
                cb: (e: { latLng?: { lat: () => number; lng: () => number } }) => void
              ) => void;
            };
          };
        };
      };
      if (!ok || !w.google?.maps || !containerRef.current) {
        setMapAvailable(false);
        return;
      }
      const map = new w.google.maps.Map(containerRef.current, {
        center: hasCoords ? { lat: latitude, lng: longitude } : INDIA_CENTER,
        zoom: hasCoords ? 15 : INDIA_ZOOM,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false,
      });
      map.addListener("click", (e) => {
        if (!e.latLng) return;
        const lat = Number(e.latLng.lat().toFixed(6));
        const lng = Number(e.latLng.lng().toFixed(6));
        onChange({ latitude: lat, longitude: lng });
        setStatusMsg("Pin placed. Drag to adjust.");
        setErrorMsg("");
      });
      mapRef.current = map;
      setMapAvailable(true);
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    if (!mapAvailable) return;
    if (hasCoords) {
      placeMarker(latitude, longitude, true);
    } else if (markerRef.current) {
      markerRef.current.setMap(null);
      markerRef.current = null;
    }
  }, [mapAvailable, hasCoords, latitude, longitude, placeMarker]);

  // 300ms debounced Places API (New) autocomplete via our server proxy (min 3 chars, India only)
  React.useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 3) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      setSearching(true);
      setErrorMsg("");
      try {
        const res = await fetch("/api/maps/autocomplete", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            input: trimmed,
            sessionToken: sessionTokenRef.current,
            mode,
            city,
          }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          fallback?: boolean;
          error?: string;
          suggestions?: PlaceSuggestion[];
        };
        if (!data.ok || data.fallback) {
          setSuggestions([]);
          if (data.error) setErrorMsg(data.error);
        } else {
          setSuggestions(Array.isArray(data.suggestions) ? data.suggestions : []);
        }
      } catch {
        setSuggestions([]);
        setErrorMsg("Search unavailable. Enter address manually.");
      } finally {
        setSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query, mode, city]);

  const handleSelectSuggestion = async (s: PlaceSuggestion) => {
    setSuggestions([]);
    setQuery(s.fullText);
    setSearching(true);
    setErrorMsg("");
    try {
      const res = await fetch(
        `/api/maps/place-details?placeId=${encodeURIComponent(
          s.placeId
        )}&sessionToken=${encodeURIComponent(sessionTokenRef.current)}`
      );
      const data = (await res.json()) as {
        ok?: boolean;
        place?: {
          name?: string;
          address?: string;
          city?: string;
          latitude?: number;
          longitude?: number;
        };
        error?: string;
      };
      // Start a fresh session token after selecting a place
      sessionTokenRef.current = createSessionToken();
      if (!data.ok || !data.place) {
        setErrorMsg(data.error ?? "Could not load place details.");
        return;
      }
      onChange({
        name: data.place.name,
        address: data.place.address,
        city: data.place.city,
        latitude: data.place.latitude,
        longitude: data.place.longitude,
      });
      setStatusMsg(`Pinned: ${data.place.name || data.place.address}`);
    } catch {
      setErrorMsg("Could not load place details.");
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
      <div className="relative">
        <div className="flex items-center gap-2 rounded-[10px] border border-border bg-surface px-3 focus-within:border-focus focus-within:ring-2 focus-within:ring-primary/20">
          <Search className="h-4 w-4 text-muted shrink-0" aria-hidden="true" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              mode === "hospital"
                ? "Search hospital in India (min 3 letters)"
                : "Search business or address in India (min 3 letters)"
            }
            className="h-11 w-full bg-transparent text-[15px] text-ink focus:outline-none"
          />
          {searching ? (
            <Loader2 className="h-4 w-4 animate-spin text-primary shrink-0" aria-hidden="true" />
          ) : null}
        </div>

        {suggestions.length > 0 ? (
          <ul
            role="listbox"
            className="absolute z-30 mt-1 w-full max-h-60 overflow-auto rounded-xl border border-border bg-surface shadow-md divide-y divide-border"
          >
            {suggestions.map((s) => (
              <li key={s.placeId}>
                <button
                  type="button"
                  onClick={() => handleSelectSuggestion(s)}
                  className="w-full px-3.5 py-2.5 text-start hover:bg-tint transition-colors cursor-pointer"
                >
                  <p className="text-[14px] font-semibold text-ink">
                    {s.primaryText}
                  </p>
                  {s.secondaryText ? (
                    <p className="text-[12px] text-muted truncate">
                      {s.secondaryText}
                    </p>
                  ) : null}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={locating}
          onClick={handleUseCurrentLocation}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-tint-border bg-surface px-3.5 text-[13px] font-semibold text-primary hover:bg-tint disabled:opacity-60 cursor-pointer"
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
        <span className="text-[13px] text-muted tabular-nums">
          {hasCoords
            ? `Pinned: ${latitude.toFixed(5)}, ${longitude.toFixed(5)}`
            : "Map centered on India"}
        </span>
      </div>

      {mapAvailable === false ? (
        <div className="rounded-xl border border-warning-border bg-saffron-tint px-4 py-3 text-[13px] text-warning-text">
          Google Maps key not configured yet. Type the address manually in the form above — saving still works normally.
        </div>
      ) : (
        <div
          ref={containerRef}
          style={{ height: 240 }}
          className={`w-full overflow-hidden rounded-xl border border-border bg-surface ${
            mapAvailable ? "" : "skeleton-shimmer"
          }`}
          aria-label="Interactive Google Maps location picker"
        />
      )}

      {statusMsg ? (
        <p className="text-[13px] font-medium text-success" role="status">
          {statusMsg}
        </p>
      ) : null}
      {errorMsg ? (
        <p className="text-[13px] font-medium text-warning-text" role="alert">
          {errorMsg}
        </p>
      ) : null}
    </div>
  );
}

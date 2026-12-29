"use client";

import * as React from "react";
import { MapPin } from "lucide-react";
import { DirectionsButton } from "@/components/ui/ActionButtons";

interface GoogleGlobal {
  maps?: {
    Map: new (el: HTMLElement, opts: Record<string, unknown>) => {
      setCenter: (pos: { lat: number; lng: number }) => void;
      setZoom: (z: number) => void;
      addListener: (event: string, cb: (e: { latLng?: { lat: () => number; lng: () => number } }) => void) => void;
    };
    Marker: new (opts: Record<string, unknown>) => {
      setPosition: (pos: { lat: number; lng: number }) => void;
      setMap: (map: unknown) => void;
      getPosition: () => { lat: () => number; lng: () => number } | null;
      addListener: (event: string, cb: () => void) => void;
    };
  };
}

let loaderPromise: Promise<boolean> | null = null;

export function loadGoogleMapsScript(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  const w = window as unknown as { google?: GoogleGlobal };
  if (w.google?.maps) return Promise.resolve(true);

  const key = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  if (!key) return Promise.resolve(false);

  if (!loaderPromise) {
    loaderPromise = new Promise<boolean>((resolve) => {
      const existing = document.getElementById("samaj-google-maps-js");
      if (existing) {
        existing.addEventListener("load", () => resolve(Boolean(w.google?.maps)));
        existing.addEventListener("error", () => resolve(false));
        return;
      }
      const script = document.createElement("script");
      script.id = "samaj-google-maps-js";
      script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
        key
      )}&language=en&region=IN`;
      script.async = true;
      script.defer = true;
      script.onload = () => resolve(Boolean(w.google?.maps));
      script.onerror = () => resolve(false);
      document.head.appendChild(script);
    });
  }
  return loaderPromise;
}

export interface GoogleMapViewProps {
  title: string;
  address: string;
  latitude?: number;
  longitude?: number;
  height?: number;
  showDirectionsButton?: boolean;
}

export function GoogleMapView({
  title,
  address,
  latitude,
  longitude,
  height = 220,
  showDirectionsButton = true,
}: GoogleMapViewProps) {
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const [mapReady, setMapReady] = React.useState(false);
  const [mapFailed, setMapFailed] = React.useState(false);

  const hasCoords =
    typeof latitude === "number" &&
    typeof longitude === "number" &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude);

  React.useEffect(() => {
    if (!hasCoords) return;
    let active = true;
    loadGoogleMapsScript().then((ok) => {
      if (!active) return;
      const w = window as unknown as { google?: GoogleGlobal };
      if (!ok || !w.google?.maps || !containerRef.current) {
        setMapFailed(true);
        return;
      }
      const center = { lat: latitude, lng: longitude };
      const map = new w.google.maps.Map(containerRef.current, {
        center,
        zoom: 15,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false,
      });
      new w.google.maps.Marker({
        position: center,
        map,
        title,
      });
      setMapReady(true);
    });
    return () => {
      active = false;
    };
  }, [hasCoords, latitude, longitude, title]);

  const mapsDestination = hasCoords
    ? `${latitude},${longitude}`
    : `${title}, ${address}`;

  if (!hasCoords || mapFailed) {
    return (
      <div className="rounded-xl border border-border bg-canvas p-4 space-y-2.5">
        <div className="flex items-start gap-2.5 text-[14px] text-ink">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <div>
            <p className="font-semibold">{title}</p>
            <p className="text-muted">{address}</p>
            {!hasCoords ? (
              <p className="mt-1 text-[13px] text-muted">
                Map pin not set yet. Open in Google Maps to search this address.
              </p>
            ) : (
              <p className="mt-1 text-[13px] text-muted">
                Google Maps preview unavailable. Use Get directions to open Google Maps.
              </p>
            )}
          </div>
        </div>
        {showDirectionsButton ? (
          <DirectionsButton destination={mapsDestination} label="Get directions" />
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      <div
        ref={containerRef}
        style={{ height }}
        className={`w-full overflow-hidden rounded-xl border border-border bg-canvas ${
          mapReady ? "" : "skeleton-shimmer"
        }`}
        aria-label={`Google Map showing ${title}`}
      />
      <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-muted">
        <span className="truncate">{address}</span>
        {showDirectionsButton ? (
          <DirectionsButton destination={mapsDestination} label="Get directions" />
        ) : null}
      </div>
    </div>
  );
}

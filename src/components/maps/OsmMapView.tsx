"use client";

import * as React from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { MapPin } from "lucide-react";
import { DirectionsButton } from "@/components/ui/ActionButtons";

// Fix default marker icon URLs cleanly using a crisp maroon SVG pin (avoids broken asset paths in Next.js)
const MAROON_PIN = L.divIcon({
  className: "",
  html: `<div style="width:28px;height:28px;border-radius:9999px 9999px 9999px 0;background:#661D33;border:3px solid #FFFFFF;transform:rotate(-45deg);box-shadow:0 2px 6px rgba(0,0,0,0.3);"></div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 28],
});

export interface OsmMapViewProps {
  title: string;
  address: string;
  latitude?: number;
  longitude?: number;
  height?: number;
  showDirectionsButton?: boolean;
}

export function OsmMapView({
  title,
  address,
  latitude,
  longitude,
  height = 220,
  showDirectionsButton = true,
}: OsmMapViewProps) {
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const mapRef = React.useRef<L.Map | null>(null);
  const hasCoords =
    typeof latitude === "number" &&
    typeof longitude === "number" &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude);

  React.useEffect(() => {
    if (!hasCoords || !containerRef.current) return;
    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }

    const map = L.map(containerRef.current, {
      center: [latitude, longitude],
      zoom: 15,
      scrollWheelZoom: false,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    L.marker([latitude, longitude], { icon: MAROON_PIN })
      .addTo(map)
      .bindPopup(title);

    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [hasCoords, latitude, longitude, title]);

  const mapsDestination = hasCoords
    ? `${latitude},${longitude}`
    : `${title}, ${address}`;

  if (!hasCoords) {
    return (
      <div className="rounded-xl border border-border bg-canvas p-4 space-y-2.5">
        <div className="flex items-start gap-2.5 text-[14px] text-ink">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <div>
            <p className="font-semibold">{title}</p>
            <p className="text-muted">{address}</p>
            <p className="mt-1 text-[13px] text-muted">
              Map pin not set yet. Open in Google Maps to search this address.
            </p>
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
        className="w-full overflow-hidden rounded-xl border border-border z-0"
        aria-label={`Map showing ${title}`}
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

"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import type { GoogleMapViewProps } from "./GoogleMapView";
import type { GoogleLocationPickerProps } from "./GoogleLocationPicker";

export const LazyGoogleMapView = dynamic<GoogleMapViewProps>(
  () => import("./GoogleMapView").then((m) => m.GoogleMapView),
  {
    ssr: false,
    loading: () =>
      React.createElement("div", {
        className:
          "h-[220px] w-full animate-pulse rounded-xl border border-border bg-canvas",
      }),
  }
);

export const LazyGoogleLocationPicker = dynamic<GoogleLocationPickerProps>(
  () => import("./GoogleLocationPicker").then((m) => m.GoogleLocationPicker),
  {
    ssr: false,
    loading: () =>
      React.createElement("div", {
        className:
          "h-[280px] w-full animate-pulse rounded-xl border border-border bg-canvas",
      }),
  }
);

// Keep legacy export aliases pointing to Google Maps so all screens use Google Maps cleanly
export const LazyOsmMapView = LazyGoogleMapView;
export const LazyOsmLocationPicker = LazyGoogleLocationPicker;

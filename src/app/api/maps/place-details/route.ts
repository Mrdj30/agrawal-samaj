import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * Server-side Places API (New) Place Details proxy.
 * Uses the same sessionToken as autocomplete to optimize Google billing.
 * Never exposes GOOGLE_MAPS_SERVER_API_KEY to browser or mobile clients.
 */
export async function GET(request: Request) {
  const apiKey = process.env.GOOGLE_MAPS_SERVER_API_KEY;
  if (!apiKey) {
    return NextResponse.json({
      ok: false,
      fallback: true,
      error: "Google Maps server key is not configured.",
    });
  }

  const { searchParams } = new URL(request.url);
  const placeId = (searchParams.get("placeId") ?? "").trim();
  const sessionToken = (searchParams.get("sessionToken") ?? "").trim();
  if (!placeId) {
    return NextResponse.json(
      { ok: false, error: "placeId is required." },
      { status: 400 }
    );
  }

  const params = new URLSearchParams({ languageCode: "en", regionCode: "IN" });
  if (sessionToken) params.set("sessionToken", sessionToken);

  try {
    const res = await fetch(
      `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}?${params.toString()}`,
      {
        headers: {
          "X-Goog-Api-Key": apiKey,
          "X-Goog-FieldMask": "displayName,formattedAddress,location,addressComponents",
        },
      }
    );

    if (!res.ok) {
      return NextResponse.json({
        ok: false,
        fallback: true,
        error: "Could not fetch place details. Enter address manually.",
      });
    }

    const data = (await res.json()) as {
      displayName?: { text?: string };
      formattedAddress?: string;
      location?: { latitude?: number; longitude?: number };
      addressComponents?: Array<{
        longText?: string;
        types?: string[];
      }>;
    };

    const components = data.addressComponents ?? [];
    const cityComp =
      components.find((c) => c.types?.includes("locality")) ??
      components.find((c) => c.types?.includes("administrative_area_level_2")) ??
      components.find((c) => c.types?.includes("administrative_area_level_3"));

    return NextResponse.json({
      ok: true,
      place: {
        name: data.displayName?.text ?? "",
        address: data.formattedAddress ?? "",
        city: cityComp?.longText ?? "",
        latitude: data.location?.latitude,
        longitude: data.location?.longitude,
      },
    });
  } catch {
    return NextResponse.json({
      ok: false,
      fallback: true,
      error: "Network error fetching place details.",
    });
  }
}

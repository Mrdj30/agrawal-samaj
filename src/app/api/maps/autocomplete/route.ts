import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// Approximate city centers used only as soft locationBias for hospital search (never saved as records)
const CITY_BIAS: Record<string, { latitude: number; longitude: number }> = {
  akola: { latitude: 20.7002, longitude: 77.0082 },
  amravati: { latitude: 20.932, longitude: 77.7523 },
  nagpur: { latitude: 21.1458, longitude: 79.0882 },
  pune: { latitude: 18.5204, longitude: 73.8567 },
};

/**
 * Server-side Places API (New) Autocomplete proxy.
 * Keeps GOOGLE_MAPS_SERVER_API_KEY strictly on the server (never exposed to browser or mobile app).
 * Limited to India (regionCode: "IN", includedRegionCodes: ["in"]).
 */
export async function POST(request: Request) {
  const apiKey = process.env.GOOGLE_MAPS_SERVER_API_KEY;
  if (!apiKey) {
    return NextResponse.json({
      ok: false,
      fallback: true,
      error: "Google Maps server key is not configured. Enter address manually.",
      suggestions: [],
    });
  }

  let body: {
    input?: string;
    sessionToken?: string;
    mode?: "business" | "hospital";
    city?: string;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request body.", suggestions: [] },
      { status: 400 }
    );
  }

  const input = (body.input ?? "").trim();
  if (input.length < 3) {
    return NextResponse.json({ ok: true, suggestions: [] });
  }

  const payload: Record<string, unknown> = {
    input,
    languageCode: "en",
    regionCode: "IN",
    includedRegionCodes: ["in"],
    ...(body.sessionToken ? { sessionToken: body.sessionToken } : {}),
  };

  if (body.mode === "hospital") {
    payload.includedPrimaryTypes = ["hospital"];
    const cityKey = (body.city ?? "").trim().toLowerCase();
    const biasCenter = CITY_BIAS[cityKey];
    if (biasCenter) {
      payload.locationBias = {
        circle: {
          center: biasCenter,
          radius: 25000,
        },
      };
    }
  }

  try {
    const res = await fetch("https://places.googleapis.com/v1/places:autocomplete", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": apiKey,
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      return NextResponse.json({
        ok: false,
        fallback: true,
        error: "Place search is temporarily unavailable. Enter address manually.",
        suggestions: [],
      });
    }

    const data = (await res.json()) as {
      suggestions?: Array<{
        placePrediction?: {
          placeId?: string;
          text?: { text?: string };
          structuredFormat?: {
            mainText?: { text?: string };
            secondaryText?: { text?: string };
          };
        };
      }>;
    };

    const suggestions = (data.suggestions ?? [])
      .map((s) => s.placePrediction)
      .filter((p): p is NonNullable<typeof p> => Boolean(p?.placeId))
      .map((p) => ({
        placeId: p.placeId!,
        primaryText: p.structuredFormat?.mainText?.text ?? p.text?.text ?? "",
        secondaryText: p.structuredFormat?.secondaryText?.text ?? "",
        fullText: p.text?.text ?? p.structuredFormat?.mainText?.text ?? "",
      }));

    return NextResponse.json({ ok: true, suggestions });
  } catch {
    return NextResponse.json({
      ok: false,
      fallback: true,
      error: "Could not reach Google Places. Enter address manually.",
      suggestions: [],
    });
  }
}

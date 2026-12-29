import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth/requestUser";
import { readDatabase, writeDatabase } from "@/lib/server/db";
import type { BusinessListing } from "@/types/community";

export const dynamic = "force-dynamic";

type OwnedBusiness = BusinessListing & {
  ownerMemberCode?: string;
  landmark?: string;
  whatsappNumber?: string;
};

/**
 * Returns ONLY businesses owned by the currently signed-in member.
 */
export async function GET(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json(
      { ok: false, error: "Authentication required." },
      { status: 401 }
    );
  }

  const db = readDatabase();
  const mine = (db.businesses as OwnedBusiness[]).filter(
    (b) => b.ownerMemberCode === user.memberCode
  );
  return NextResponse.json({ ok: true, businesses: mine });
}

/**
 * Creates or edits a business owned by the signed-in member.
 * Strict ownership check: returns 403 if editing another member's business.
 * Edits to `name` or `category` reset status back to `pending` for admin re-approval.
 */
export async function POST(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json(
      { ok: false, error: "Authentication required." },
      { status: 401 }
    );
  }
  const session = { user };

  let body: {
    id?: string;
    name?: string;
    category?: string;
    address?: string;
    landmark?: string;
    city?: string;
    businessPhone?: string;
    whatsappNumber?: string;
    description?: string;
    latitude?: number | null;
    longitude?: number | null;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request body." },
      { status: 400 }
    );
  }

  const name = (body.name ?? "").trim();
  const category = (body.category ?? "").trim();
  const address = (body.address ?? "").trim();
  const businessPhone = (body.businessPhone ?? "").trim();

  if (!name || !category || !address || !businessPhone) {
    return NextResponse.json(
      {
        ok: false,
        error: "Business name, category, address, and business number are required.",
      },
      { status: 400 }
    );
  }

  const db = readDatabase();
  const list = db.businesses as OwnedBusiness[];
  let requiresReapproval = false;

  if (body.id) {
    const idx = list.findIndex((b) => b.id === body.id);
    if (idx === -1) {
      return NextResponse.json(
        { ok: false, error: "Business not found." },
        { status: 404 }
      );
    }
    const existing = list[idx];
    if (
      existing.ownerMemberCode !== session.user.memberCode &&
      session.user.role !== "admin"
    ) {
      return NextResponse.json(
        { ok: false, error: "Forbidden: you can only edit your own business." },
        { status: 403 }
      );
    }

    requiresReapproval =
      existing.name.trim().toLowerCase() !== name.toLowerCase() ||
      existing.category.trim().toLowerCase() !== category.toLowerCase();

    list[idx] = {
      ...existing,
      name,
      category,
      address,
      landmark: body.landmark?.trim() || existing.landmark,
      city: body.city?.trim() || existing.city,
      businessPhone,
      whatsappNumber: body.whatsappNumber?.trim() || businessPhone,
      description: body.description?.trim() || existing.description,
      latitude:
        body.latitude === null
          ? undefined
          : typeof body.latitude === "number" && Number.isFinite(body.latitude)
          ? body.latitude
          : existing.latitude,
      longitude:
        body.longitude === null
          ? undefined
          : typeof body.longitude === "number" && Number.isFinite(body.longitude)
          ? body.longitude
          : existing.longitude,
      status: requiresReapproval ? "pending" : existing.status,
    };
    db.businesses = list;
    writeDatabase(db);
    return NextResponse.json({
      ok: true,
      business: list[idx],
      requiresReapproval,
    });
  }

  const created: OwnedBusiness = {
    id: `biz-${Date.now()}`,
    businessCode: `B-${Math.floor(1000 + Math.random() * 9000)}`,
    ownerMemberCode: session.user.memberCode,
    ownerName: session.user.name,
    name,
    category,
    city: body.city?.trim() || "Akola",
    hours: "9:30 AM – 8:00 PM",
    address,
    landmark: body.landmark?.trim() || undefined,
    description: body.description?.trim() || "",
    businessPhone,
    whatsappNumber: body.whatsappNumber?.trim() || businessPhone,
    latitude:
      typeof body.latitude === "number" && Number.isFinite(body.latitude)
        ? body.latitude
        : undefined,
    longitude:
      typeof body.longitude === "number" && Number.isFinite(body.longitude)
        ? body.longitude
        : undefined,
    status: "pending",
  };
  list.unshift(created);
  db.businesses = list;
  writeDatabase(db);
  return NextResponse.json({ ok: true, business: created, requiresReapproval: true });
}

/**
 * Deletes a business owned by the signed-in member (403 for other owners).
 */
export async function DELETE(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json(
      { ok: false, error: "Authentication required." },
      { status: 401 }
    );
  }
  const session = { user };

  const { searchParams } = new URL(request.url);
  const id = (searchParams.get("id") ?? "").trim();
  if (!id) {
    return NextResponse.json({ ok: false, error: "Missing id." }, { status: 400 });
  }

  const db = readDatabase();
  const list = db.businesses as OwnedBusiness[];
  const target = list.find((b) => b.id === id);
  if (!target) {
    return NextResponse.json({ ok: false, error: "Business not found." }, { status: 404 });
  }
  if (
    target.ownerMemberCode !== session.user.memberCode &&
    session.user.role !== "admin"
  ) {
    return NextResponse.json(
      { ok: false, error: "Forbidden: you can only delete your own business." },
      { status: 403 }
    );
  }

  db.businesses = list.filter((b) => b.id !== id);
  writeDatabase(db);
  return NextResponse.json({ ok: true });
}

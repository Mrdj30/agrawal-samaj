import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth/requestUser";
import { readDatabase, writeDatabase } from "@/lib/server/db";
import type { BusinessListing } from "@/types/community";

export const dynamic = "force-dynamic";

type AdminBusinessRow = BusinessListing & {
  whatsappNumber?: string;
  landmark?: string;
  rejectionReason?: string;
};

function computeBusinessCounts(list: AdminBusinessRow[]) {
  return {
    pending: list.filter((b) => b.status === "pending").length,
    approved: list.filter((b) => b.status === "approved").length,
    rejected: list.filter((b) => b.status === "rejected").length,
  };
}

/**
 * GET /api/admin/businesses
 * Admin-only endpoint returning all business listings and status counts.
 */
export async function GET(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user || user.role !== "admin") {
    return NextResponse.json(
      { ok: false, error: "Admin permission required." },
      { status: 403 }
    );
  }

  const db = readDatabase();
  const businesses = (db.businesses ?? []) as AdminBusinessRow[];
  return NextResponse.json({
    ok: true,
    businesses,
    counts: computeBusinessCounts(businesses),
  });
}

/**
 * POST /api/admin/businesses
 * Admin-only actions: approve | reject (with reason) | edit | delete
 */
export async function POST(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user || user.role !== "admin") {
    return NextResponse.json(
      { ok: false, error: "Admin permission required." },
      { status: 403 }
    );
  }

  let body: {
    id?: string;
    action?: "approve" | "reject" | "edit" | "delete";
    reason?: string;
    patch?: {
      name?: string;
      ownerName?: string;
      category?: string;
      address?: string;
      city?: string;
      businessPhone?: string;
      whatsappNumber?: string;
      description?: string;
    };
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request body." },
      { status: 400 }
    );
  }

  const id = (body.id ?? "").trim();
  const action = body.action;
  if (!id || !["approve", "reject", "edit", "delete"].includes(action ?? "")) {
    return NextResponse.json(
      { ok: false, error: "Valid id and action are required." },
      { status: 400 }
    );
  }

  const db = readDatabase();
  const list = (db.businesses ?? []) as AdminBusinessRow[];
  const idx = list.findIndex((b) => b.id === id);
  if (idx === -1) {
    return NextResponse.json(
      { ok: false, error: "Business listing not found." },
      { status: 404 }
    );
  }

  if (action === "reject") {
    const reason = (body.reason ?? "").trim();
    if (!reason) {
      return NextResponse.json(
        { ok: false, error: "Rejection reason is required." },
        { status: 400 }
      );
    }
    list[idx].status = "rejected";
    list[idx].rejectionReason = reason;
  } else if (action === "approve") {
    list[idx].status = "approved";
    list[idx].rejectionReason = undefined;
  } else if (action === "edit" && body.patch) {
    const p = body.patch;
    list[idx] = {
      ...list[idx],
      name: p.name?.trim() || list[idx].name,
      ownerName: p.ownerName?.trim() || list[idx].ownerName,
      category: p.category?.trim() || list[idx].category,
      address: p.address?.trim() || list[idx].address,
      city: p.city?.trim() || list[idx].city,
      businessPhone: p.businessPhone?.trim() || list[idx].businessPhone,
      whatsappNumber: p.whatsappNumber?.trim() || list[idx].whatsappNumber,
      description: p.description?.trim() ?? list[idx].description,
    };
  } else if (action === "delete") {
    list.splice(idx, 1);
  }

  db.businesses = list;
  writeDatabase(db);

  return NextResponse.json({
    ok: true,
    businesses: list,
    counts: computeBusinessCounts(list),
    message:
      action === "approve"
        ? "Business approved."
        : action === "reject"
        ? "Business rejected."
        : action === "edit"
        ? "Business updated."
        : "Business removed.",
  });
}

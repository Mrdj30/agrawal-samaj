import { NextResponse } from "next/server";
import {
  findAccountOnServer,
  getApplicationByEmailOnServer,
} from "@/lib/server/store";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const email = (searchParams.get("email") ?? "").trim().toLowerCase();
  if (!email) {
    return NextResponse.json({ ok: true, status: "none" });
  }

  const app = getApplicationByEmailOnServer(email);
  const account = findAccountOnServer(email);

  if (app) {
    return NextResponse.json({
      ok: true,
      status: app.status,
      referenceCode: app.referenceCode,
      memberCode: app.memberCode ?? account?.memberCode,
      rejectionReason: app.rejectionReason,
      application: app,
    });
  }

  if (account) {
    return NextResponse.json({
      ok: true,
      status: "approved",
      memberCode: account.memberCode,
      referenceCode: account.memberCode,
    });
  }

  return NextResponse.json({ ok: true, status: "none" });
}

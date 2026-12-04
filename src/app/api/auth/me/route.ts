import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/auth";

export const runtime = "nodejs";

export async function GET() {
  const auth = await requireApiSession();
  if (auth.error) {
    return auth.error;
  }

  return NextResponse.json({
    user: {
      id: auth.session.userId,
      email: auth.session.email,
      name: auth.session.name,
      role: auth.session.role,
      initials: auth.session.initials,
      profile: auth.session.profile,
    },
  });
}

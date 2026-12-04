import { UserRole } from "@prisma/client";
import { NextResponse } from "next/server";
import {
  ensureStudentProfile,
  setSessionCookie,
  signSessionToken,
} from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { apiError, demoLoginSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = demoLoginSchema.safeParse(body);

    if (!parsed.success) {
      return apiError(
        400,
        "VALIDATION_ERROR",
        "Persona must be either 'student' or 'admin'."
      );
    }

    const { persona } = parsed.data;
    const targetEmail =
      persona === "admin"
        ? "admin@buildemics.dev"
        : "demo.student@buildemics.dev";

    const user = await prisma.user.findUnique({
      where: { email: targetEmail },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
      },
    });

    if (!user || (persona === "admin" && user.role !== UserRole.ADMIN)) {
      return apiError(
        503,
        "DEMO_SEED_MISSING",
        "Demo account is not seeded yet. Run database seed first."
      );
    }

    if (persona === "student" && user.role === UserRole.STUDENT) {
      await ensureStudentProfile(user.id);
    }

    const token = await signSessionToken({
      userId: user.id,
      role: user.role,
    });
    await setSessionCookie(token);

    return NextResponse.json({
      user,
      redirectTo: persona === "admin" ? "/admin" : "/dashboard",
    });
  } catch (error) {
    console.error("POST /api/auth/demo failed:", error);
    return apiError(500, "INTERNAL_ERROR", "Unable to start demo session.");
  }
}

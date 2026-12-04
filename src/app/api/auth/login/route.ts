import { UserRole } from "@prisma/client";
import { NextResponse } from "next/server";
import {
  ensureStudentProfile,
  setSessionCookie,
  signSessionToken,
  verifyPassword,
} from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { apiError, loginSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return apiError(
        400,
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "Invalid login credentials.",
        { issues: parsed.error.flatten().fieldErrors }
      );
    }

    const { email, password } = parsed.data;

    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        passwordHash: true,
      },
    });

    if (!user) {
      return apiError(401, "INVALID_CREDENTIALS", "Invalid email or password.");
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      return apiError(401, "INVALID_CREDENTIALS", "Invalid email or password.");
    }

    if (user.role === UserRole.STUDENT) {
      await ensureStudentProfile(user.id);
    }

    const token = await signSessionToken({
      userId: user.id,
      role: user.role,
    });
    await setSessionCookie(token);

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("POST /api/auth/login failed:", error);
    return apiError(500, "INTERNAL_ERROR", "Unable to sign in right now.");
  }
}

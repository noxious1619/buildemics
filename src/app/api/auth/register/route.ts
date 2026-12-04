import { UserRole } from "@prisma/client";
import { NextResponse } from "next/server";
import {
  hashPassword,
  setSessionCookie,
  signSessionToken,
} from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { computeInitials, generateUniqueSlug } from "@/lib/slug";
import { apiError, registerSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      return apiError(
        400,
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "Invalid registration details.",
        { issues: parsed.error.flatten().fieldErrors }
      );
    }

    const { name, email, password } = parsed.data;

    const existingUser = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existingUser) {
      return apiError(
        409,
        "EMAIL_TAKEN",
        "An account with this email already exists."
      );
    }

    const passwordHash = await hashPassword(password);
    const slug = await generateUniqueSlug(name);
    const initials = computeInitials(name);

    const created = await prisma.$transaction(
      async (tx) => {
        const user = await tx.user.create({
          data: {
            email,
            passwordHash,
            name,
            role: UserRole.STUDENT,
          },
          select: {
            id: true,
            email: true,
            name: true,
            role: true,
          },
        });

        const profile = await tx.studentProfile.create({
          data: {
            userId: user.id,
            slug,
            fullName: name,
            initials,
            primarySubject: "Interdisciplinary Research",
            headline: "",
            skills: [],
            links: {},
            publicConsent: false,
            showSchool: true,
            showEmail: false,
            isBuildemicsResearcher: false,
          },
          select: {
            slug: true,
          },
        });

        return { user, profileSlug: profile.slug };
      },
      { maxWait: 10_000, timeout: 15_000 }
    );

    const token = await signSessionToken({
      userId: created.user.id,
      role: created.user.role,
    });
    await setSessionCookie(token);

    return NextResponse.json(
      {
        user: created.user,
        profileSlug: created.profileSlug,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/auth/register failed:", error);
    return apiError(500, "INTERNAL_ERROR", "Unable to create account right now.");
  }
}

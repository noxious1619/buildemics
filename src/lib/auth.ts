import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { computeInitials, generateUniqueSlug } from "@/lib/slug";
import { apiError } from "@/lib/validation";

export const SESSION_COOKIE_NAME = "buildemics_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface SessionTokenPayload {
  userId: string;
  role: UserRole;
}

export interface AuthenticatedSession {
  userId: string;
  email: string;
  name: string;
  role: UserRole;
  initials: string;
  profile: {
    id: string;
    slug: string;
    initials: string;
    publicConsent: boolean;
  } | null;
}

function getAuthSecretKey(): Uint8Array {
  const secret = process.env.AUTH_SECRET?.trim();
  if (!secret) {
    throw new Error("AUTH_SECRET environment variable must be configured.");
  }
  if (secret.length < 32) {
    return new Uint8Array(createHash("sha256").update(secret).digest());
  }
  return new TextEncoder().encode(secret);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(
  password: string,
  passwordHash: string
): Promise<boolean> {
  return bcrypt.compare(password, passwordHash);
}

export async function signSessionToken(
  payload: SessionTokenPayload
): Promise<string> {
  return new SignJWT({ role: payload.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.userId)
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getAuthSecretKey());
}

export async function verifySessionToken(
  token: string
): Promise<SessionTokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getAuthSecretKey(), {
      algorithms: ["HS256"],
    });
    if (
      typeof payload.sub !== "string" ||
      (payload.role !== UserRole.STUDENT && payload.role !== UserRole.ADMIN)
    ) {
      return null;
    }
    return {
      userId: payload.sub,
      role: payload.role,
    };
  } catch {
    return null;
  }
}

function shouldUseSecureCookie(): boolean {
  if (process.env.NODE_ENV !== "production") return false;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  if (siteUrl.startsWith("http://localhost") || siteUrl.startsWith("http://127.0.0.1")) {
    return false;
  }
  return Boolean(process.env.VERCEL === "1" || siteUrl.startsWith("https://"));
}

export async function setSessionCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookie(),
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookie(),
    path: "/",
    maxAge: 0,
  });
}

export async function getSession(): Promise<AuthenticatedSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const verified = await verifySessionToken(token);
  if (!verified) return null;

  const user = await prisma.user.findUnique({
    where: { id: verified.userId },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      profile: {
        select: {
          id: true,
          slug: true,
          initials: true,
          publicConsent: true,
        },
      },
    },
  });

  if (!user) return null;

  return {
    userId: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    initials: user.profile?.initials ?? computeInitials(user.name),
    profile: user.profile,
  };
}

/**
 * Server Component page guard: redirects unauthenticated visitors to /login.
 */
export async function requirePageSession(): Promise<AuthenticatedSession> {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  return session;
}

/**
 * Server Component admin page guard: redirects unauthenticated to /login,
 * and non-admin STUDENT sessions to /dashboard.
 */
export async function requirePageAdmin(): Promise<AuthenticatedSession> {
  const session = await requirePageSession();
  if (session.role !== UserRole.ADMIN) {
    redirect("/dashboard");
  }
  return session;
}

/**
 * API Route guard: returns 401 JSON envelope when unauthenticated (never 307 redirect).
 */
export async function requireApiSession(): Promise<
  | { session: AuthenticatedSession; error?: undefined }
  | { session?: undefined; error: NextResponse }
> {
  const session = await getSession();
  if (!session) {
    return {
      error: apiError(401, "UNAUTHORIZED", "Authentication required."),
    };
  }
  return { session };
}

/**
 * API Route admin guard: returns 401/403 JSON envelope (never 307 redirect).
 */
export async function requireApiAdmin(): Promise<
  | { session: AuthenticatedSession; error?: undefined }
  | { session?: undefined; error: NextResponse }
> {
  const authResult = await requireApiSession();
  if (authResult.error) {
    return authResult;
  }
  if (authResult.session.role !== UserRole.ADMIN) {
    return {
      error: apiError(403, "FORBIDDEN", "Admin privileges required."),
    };
  }
  return { session: authResult.session };
}

/**
 * Ensures a STUDENT account has a private StudentProfile row.
 * Explicitly refuses ADMIN accounts so admins never pollute student profiles.
 */
export async function ensureStudentProfile(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      role: true,
      profile: {
        select: {
          id: true,
          slug: true,
          initials: true,
          publicConsent: true,
        },
      },
    },
  });

  if (!user || user.role === UserRole.ADMIN) {
    return null;
  }

  if (user.profile) {
    return user.profile;
  }

  const slug = await generateUniqueSlug(user.name);
  const initials = computeInitials(user.name);

  return prisma.studentProfile.create({
    data: {
      userId: user.id,
      slug,
      fullName: user.name,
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
      id: true,
      slug: true,
      initials: true,
      publicConsent: true,
    },
  });
}

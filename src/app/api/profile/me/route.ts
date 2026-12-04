import { NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { ensureStudentProfile, requireApiSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sanitizeLinks, sanitizeUrl } from "@/lib/privacy";
import { revalidatePublicProfilePaths } from "@/lib/revalidate";
import { computeInitials } from "@/lib/slug";
import { apiError, profileUpdateSchema } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function formatOwnerProfile(profile: {
  id: string;
  slug: string;
  fullName: string;
  initials: string;
  grade: number | null;
  school: string | null;
  primarySubject: string;
  headline: string;
  researchQuestion: string | null;
  cohortNote: string | null;
  skills: string[];
  links: unknown;
  publicConsent: boolean;
  showSchool: boolean;
  showEmail: boolean;
  isBuildemicsResearcher: boolean;
  publishedAt: Date | null;
  updatedAt: Date;
  user: { email: string };
  projects: Array<{
    id: string;
    title: string;
    roleBadge: string | null;
    description: string;
    metricsHighlight: string | null;
    skills: string[];
    repoUrl: string | null;
    paperUrl: string | null;
    demoUrl: string | null;
    sortOrder: number;
  }>;
  uploads: Array<{
    id: string;
    kind: string;
    fileName: string | null;
    fileSizeBytes: number | null;
    sourceUrl: string | null;
    rawText: string;
    createdAt: Date;
  }>;
}) {
  return {
    id: profile.id,
    slug: profile.slug,
    fullName: profile.fullName,
    initials: profile.initials,
    email: profile.user.email,
    grade: profile.grade,
    school: profile.school,
    primarySubject: profile.primarySubject,
    headline: profile.headline,
    researchQuestion: profile.researchQuestion,
    cohortNote: profile.cohortNote,
    skills: profile.skills,
    links: sanitizeLinks(profile.links),
    publicConsent: profile.publicConsent,
    showSchool: profile.showSchool,
    showEmail: profile.showEmail,
    isBuildemicsResearcher: profile.isBuildemicsResearcher,
    publishedAt: profile.publishedAt ? profile.publishedAt.toISOString() : null,
    updatedAt: profile.updatedAt.toISOString(),
    projects: profile.projects
      .slice()
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((p) => ({
        id: p.id,
        title: p.title,
        roleBadge: p.roleBadge,
        description: p.description,
        metricsHighlight: p.metricsHighlight,
        skills: p.skills,
        repoUrl: p.repoUrl,
        paperUrl: p.paperUrl,
        demoUrl: p.demoUrl,
        sortOrder: p.sortOrder,
      })),
    uploads: profile.uploads.map((u) => ({
      id: u.id,
      kind: u.kind,
      fileName: u.fileName,
      fileSizeBytes: u.fileSizeBytes,
      sourceUrl: u.sourceUrl,
      extractedCharCount: u.rawText.length,
      previewText: u.rawText.slice(0, 140),
      createdAt: u.createdAt.toISOString(),
    })),
  };
}

export async function GET() {
  const auth = await requireApiSession();
  if (auth.error) return auth.error;

  if (auth.session.role === UserRole.ADMIN) {
    return apiError(
      403,
      "ADMIN_NO_STUDENT_PROFILE",
      "Admin accounts do not have a student profile."
    );
  }

  await ensureStudentProfile(auth.session.userId);

  const profile = await prisma.studentProfile.findUnique({
    where: { userId: auth.session.userId },
    include: {
      user: { select: { email: true } },
      projects: { orderBy: { sortOrder: "asc" } },
      uploads: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!profile) {
    return apiError(404, "PROFILE_NOT_FOUND", "Student profile not found.");
  }

  return NextResponse.json({ profile: formatOwnerProfile(profile) });
}

export async function PATCH(request: Request) {
  const auth = await requireApiSession();
  if (auth.error) return auth.error;

  if (auth.session.role === UserRole.ADMIN) {
    return apiError(
      403,
      "ADMIN_NO_STUDENT_PROFILE",
      "Admin accounts cannot edit student profiles here."
    );
  }

  try {
    const body = await request.json().catch(() => null);
    const parsed = profileUpdateSchema.safeParse(body);

    if (!parsed.success) {
      return apiError(
        400,
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "Invalid profile data.",
        { issues: parsed.error.flatten().fieldErrors }
      );
    }

    const existing = await prisma.studentProfile.findUnique({
      where: { userId: auth.session.userId },
      select: {
        id: true,
        slug: true,
        publicConsent: true,
        publishedAt: true,
      },
    });

    if (!existing) {
      return apiError(404, "PROFILE_NOT_FOUND", "Student profile not found.");
    }

    const input = parsed.data;
    const deduplicatedSkills: string[] = [];
    const skillSeen = new Set<string>();
    for (const sk of input.skills) {
      const trimmed = sk.trim();
      if (!trimmed) continue;
      const lower = trimmed.toLowerCase();
      if (!skillSeen.has(lower)) {
        skillSeen.add(lower);
        deduplicatedSkills.push(trimmed);
      }
    }

    const cleanLinks = sanitizeLinks(input.links);
    const initials = computeInitials(input.fullName);

    const nextConsent =
      typeof input.publicConsent === "boolean"
        ? input.publicConsent
        : existing.publicConsent;

    if (nextConsent && input.fullName.trim().length < 2) {
      return apiError(
        400,
        "VALIDATION_ERROR",
        "Full name is required before publishing to the public directory."
      );
    }

    await prisma.$transaction(
      async (tx) => {
        await tx.studentProfile.update({
          where: { id: existing.id },
          data: {
            fullName: input.fullName.trim(),
            initials,
            grade: input.grade ?? null,
            school: input.school?.trim() || null,
            primarySubject: input.primarySubject.trim(),
            headline: input.headline.trim(),
            researchQuestion: input.researchQuestion?.trim() || null,
            cohortNote: input.cohortNote?.trim() || null,
            skills: deduplicatedSkills,
            links: cleanLinks as Record<string, string>,
            ...(typeof input.showSchool === "boolean"
              ? { showSchool: input.showSchool }
              : {}),
            ...(typeof input.showEmail === "boolean"
              ? { showEmail: input.showEmail }
              : {}),
            publicConsent: nextConsent,
            publishedAt: nextConsent
              ? existing.publishedAt ?? new Date()
              : existing.publishedAt,
          },
        });

        await tx.project.deleteMany({
          where: { profileId: existing.id },
        });

        if (input.projects.length > 0) {
          await tx.project.createMany({
            data: input.projects.map((p, idx) => ({
              profileId: existing.id,
              title: p.title.trim(),
              roleBadge: p.roleBadge?.trim() || null,
              description: p.description.trim(),
              metricsHighlight: p.metricsHighlight?.trim() || null,
              skills: p.skills.slice(0, 10),
              repoUrl: sanitizeUrl(p.repoUrl),
              paperUrl: sanitizeUrl(p.paperUrl),
              demoUrl: sanitizeUrl(p.demoUrl),
              sortOrder: p.sortOrder ?? idx,
            })),
          });
        }
      },
      { maxWait: 10_000, timeout: 15_000 }
    );

    const updated = await prisma.studentProfile.findUniqueOrThrow({
      where: { id: existing.id },
      include: {
        user: { select: { email: true } },
        projects: { orderBy: { sortOrder: "asc" } },
        uploads: { orderBy: { createdAt: "desc" } },
      },
    });

    revalidatePublicProfilePaths(updated.slug);

    return NextResponse.json({ profile: formatOwnerProfile(updated) });
  } catch (error) {
    console.error("PATCH /api/profile/me failed:", error);
    return apiError(500, "INTERNAL_ERROR", "Unable to save profile changes.");
  }
}

export { PATCH as PUT };

import type { Project, StudentProfile } from "@prisma/client";

export interface ProfileLinks {
  github?: string;
  portfolio?: string;
  scholar?: string;
  orcid?: string;
  resumeUrl?: string;
}

export interface PublicProjectDTO {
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
}

export interface PublicProfileDTO {
  slug: string;
  fullName: string;
  initials: string;
  grade: number | null;
  school: string | null;
  email: string | null;
  primarySubject: string;
  headline: string;
  researchQuestion: string | null;
  cohortNote: string | null;
  skills: string[];
  links: ProfileLinks;
  isBuildemicsResearcher: boolean;
  projects: PublicProjectDTO[];
  updatedAt: string;
}

const DISALLOWED_PROTOCOL_PREFIX = /^(javascript|data|vbscript|file|mailto|tel):/i;

export function sanitizeUrl(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (DISALLOWED_PROTOCOL_PREFIX.test(trimmed)) {
    return null;
  }

  const hasExplicitScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed);
  const candidate = hasExplicitScheme ? trimmed : `https://${trimmed}`;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    if (!parsed.hostname || !parsed.hostname.includes(".")) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function sanitizeLinks(rawLinks: unknown): ProfileLinks {
  if (!rawLinks || typeof rawLinks !== "object" || Array.isArray(rawLinks)) {
    return {};
  }

  const source = rawLinks as Record<string, unknown>;
  const result: ProfileLinks = {};
  const keys: Array<keyof ProfileLinks> = [
    "github",
    "portfolio",
    "scholar",
    "orcid",
    "resumeUrl",
  ];

  for (const key of keys) {
    const val = source[key];
    if (typeof val === "string") {
      const safe = sanitizeUrl(val);
      if (safe) {
        result[key] = safe;
      }
    }
  }

  return result;
}

export type ProfileWithRelations = StudentProfile & {
  projects?: Project[];
  user?: { email: string } | null;
};

/**
 * Mandatory server-side privacy projection (DEC-006).
 * Every public read path MUST pass DB rows through this helper.
 */
export function toPublicProfileDTO(
  profile: ProfileWithRelations,
  userEmail?: string | null
): PublicProfileDTO | null {
  if (!profile.publicConsent) {
    return null;
  }

  const resolvedEmail = userEmail ?? profile.user?.email ?? null;
  const projects = (profile.projects ?? [])
    .slice()
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((p) => ({
      id: p.id,
      title: p.title,
      roleBadge: p.roleBadge ?? null,
      description: p.description,
      metricsHighlight: p.metricsHighlight ?? null,
      skills: p.skills ?? [],
      repoUrl: sanitizeUrl(p.repoUrl),
      paperUrl: sanitizeUrl(p.paperUrl),
      demoUrl: sanitizeUrl(p.demoUrl),
      sortOrder: p.sortOrder,
    }));

  return {
    slug: profile.slug,
    fullName: profile.fullName,
    initials: profile.initials,
    grade: profile.grade ?? null,
    school: profile.showSchool ? (profile.school ?? null) : null,
    email: profile.showEmail ? resolvedEmail : null,
    primarySubject: profile.primarySubject,
    headline: profile.headline,
    researchQuestion: profile.researchQuestion ?? null,
    cohortNote: profile.cohortNote ?? null,
    skills: profile.skills ?? [],
    links: sanitizeLinks(profile.links),
    isBuildemicsResearcher: profile.isBuildemicsResearcher,
    projects,
    updatedAt: profile.updatedAt.toISOString(),
  };
}

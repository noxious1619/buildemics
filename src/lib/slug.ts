import { prisma } from "@/lib/prisma";

export function computeInitials(fullName: string): string {
  const tokens = fullName
    .trim()
    .split(/\s+/)
    .map((t) => t.replace(/[^a-zA-Z0-9]/g, ""))
    .filter(Boolean);

  if (tokens.length >= 2) {
    return `${tokens[0][0]}${tokens[tokens.length - 1][0]}`.toUpperCase();
  }
  if (tokens.length === 1) {
    return tokens[0].slice(0, 2).toUpperCase().padEnd(2, tokens[0][0].toUpperCase());
  }
  return "ST";
}

export function toBaseSlug(fullName: string): string {
  const normalized = fullName
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  if (normalized.length < 3) {
    return "student-profile";
  }
  return normalized.slice(0, 72).replace(/-$/g, "");
}

export async function generateUniqueSlug(
  fullName: string,
  excludeProfileId?: string
): Promise<string> {
  const base = toBaseSlug(fullName);

  for (let i = 0; i < 50; i++) {
    const candidate = i === 0 ? base : `${base}-${i + 1}`;
    const existing = await prisma.studentProfile.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });

    if (!existing || (excludeProfileId && existing.id === excludeProfileId)) {
      return candidate;
    }
  }

  const randomSuffix = Math.random().toString(36).slice(2, 6);
  return `${base}-${randomSuffix}`;
}

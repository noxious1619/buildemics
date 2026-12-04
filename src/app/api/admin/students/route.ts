import { NextResponse } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { adminStudentsQuerySchema, apiError } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  try {
    const { searchParams } = new URL(request.url);
    const parsed = adminStudentsQuerySchema.safeParse({
      q: searchParams.get("q") ?? undefined,
      filter: searchParams.get("filter") ?? undefined,
    });

    if (!parsed.success) {
      return apiError(400, "VALIDATION_ERROR", "Invalid admin query parameters.");
    }

    const allProfiles = await prisma.studentProfile.findMany({
      orderBy: [
        { isBuildemicsResearcher: "desc" },
        { updatedAt: "desc" },
        { fullName: "asc" },
      ],
      select: {
        id: true,
        slug: true,
        fullName: true,
        initials: true,
        grade: true,
        school: true,
        showSchool: true,
        primarySubject: true,
        headline: true,
        publicConsent: true,
        isBuildemicsResearcher: true,
        cohortNote: true,
        updatedAt: true,
      },
    });

    const kpis = {
      total: allProfiles.length,
      verified: allProfiles.filter((p) => p.isBuildemicsResearcher).length,
      public: allProfiles.filter((p) => p.publicConsent).length,
    };

    const { q, filter } = parsed.data;
    const normQ = q.toLowerCase();

    const filtered = allProfiles.filter((p) => {
      if (filter === "verified" && !p.isBuildemicsResearcher) return false;
      if (filter === "unverified" && p.isBuildemicsResearcher) return false;
      if (normQ) {
        const hay = `${p.fullName} ${p.school ?? ""} ${p.primarySubject} ${p.headline}`.toLowerCase();
        if (!hay.includes(normQ)) return false;
      }
      return true;
    });

    return NextResponse.json({
      kpis,
      students: filtered.map((p) => ({
        ...p,
        updatedAt: p.updatedAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error("GET /api/admin/students failed:", error);
    return apiError(
      500,
      "INTERNAL_ERROR",
      "Unable to load student profiles."
    );
  }
}

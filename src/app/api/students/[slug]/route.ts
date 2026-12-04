import { NextResponse } from "next/server";
import { getPublicProfileBySlug } from "@/lib/search";
import { apiError } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const student = await getPublicProfileBySlug(slug);

    if (!student) {
      return apiError(404, "PROFILE_NOT_FOUND", "Student profile not found.");
    }

    return NextResponse.json({ student });
  } catch (error) {
    console.error("GET /api/students/[slug] failed:", error);
    return apiError(
      500,
      "INTERNAL_ERROR",
      "Unable to load student profile right now."
    );
  }
}

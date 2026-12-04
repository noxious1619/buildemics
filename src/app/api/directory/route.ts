import { NextResponse } from "next/server";
import { getPublicDirectoryData } from "@/lib/search";
import { apiError, directoryQuerySchema } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const parsed = directoryQuerySchema.safeParse({
      q: searchParams.get("q") ?? undefined,
      subject: searchParams.get("subject") ?? undefined,
      grade: searchParams.get("grade") ?? undefined,
      skill: searchParams.get("skill") ?? undefined,
      researchersOnly: searchParams.get("researchersOnly") ?? undefined,
    });

    if (!parsed.success) {
      return apiError(
        400,
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "Invalid directory query parameters.",
        { issues: parsed.error.flatten().fieldErrors }
      );
    }

    const data = await getPublicDirectoryData(parsed.data);
    return NextResponse.json(data);
  } catch (error) {
    console.error("GET /api/directory failed:", error);
    return apiError(
      500,
      "INTERNAL_ERROR",
      "Unable to load student directory right now."
    );
  }
}

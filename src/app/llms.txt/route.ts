import { NextResponse } from "next/server";
import type { PublicProfileDTO } from "@/lib/privacy";
import { getAllPublicProfiles } from "@/lib/search";
import { getSiteUrl } from "@/lib/site";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function formatStudentLine(student: PublicProfileDTO, siteUrl: string): string {
  const metaParts: string[] = [];
  if (student.grade !== null) metaParts.push(`Grade ${student.grade}`);
  if (student.school) metaParts.push(student.school);
  metaParts.push(student.primarySubject);

  const skillsStr =
    student.skills.length > 0 ? ` (Skills: ${student.skills.join(", ")})` : "";
  const summary = student.headline || student.researchQuestion || "";

  return `- [${student.fullName}](${siteUrl}/students/${student.slug}): ${metaParts.join(" · ")}${summary ? ` — ${summary}` : ""}${skillsStr}`;
}

export async function GET() {
  const siteUrl = getSiteUrl();
  const students = await getAllPublicProfiles();

  const featured = students.filter((s) => s.isBuildemicsResearcher);
  const general = students.filter((s) => !s.isBuildemicsResearcher);

  const lines: string[] = [
    "# Buildemics Student Public Directory",
    "",
    "> Publicly consented research profiles of Grades 6–12 students, featuring verified Buildemics Researchers mentored by working PhDs over 10-week research cohorts.",
    "",
    `Directory Home: ${siteUrl}/`,
    `Full Research Digest: ${siteUrl}/llms-full.txt`,
    "",
    "## Featured Buildemics Researchers",
    "",
  ];

  if (featured.length === 0) {
    lines.push("No verified Buildemics Researchers currently listed.");
  } else {
    for (const student of featured) {
      lines.push(formatStudentLine(student, siteUrl));
    }
  }

  lines.push("", "## All Public Student Profiles", "");

  if (general.length === 0 && featured.length === 0) {
    lines.push("No public student profiles currently listed.");
  } else {
    for (const student of [...featured, ...general]) {
      lines.push(formatStudentLine(student, siteUrl));
    }
  }

  lines.push("");

  return new NextResponse(lines.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

import { NextResponse } from "next/server";
import type { PublicProfileDTO } from "@/lib/privacy";
import { getAllPublicProfiles } from "@/lib/search";
import { getSiteUrl } from "@/lib/site";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function renderStudentSection(student: PublicProfileDTO, siteUrl: string): string {
  const lines: string[] = [
    `## ${student.fullName}${student.isBuildemicsResearcher ? " [Verified Buildemics Researcher]" : ""}`,
    `- Profile URL: ${siteUrl}/students/${student.slug}`,
    `- Primary Subject: ${student.primarySubject}`,
  ];

  if (student.grade !== null) {
    lines.push(`- Grade: ${student.grade}`);
  }
  if (student.school) {
    lines.push(`- School: ${student.school}`);
  }
  if (student.email) {
    lines.push(`- Email: ${student.email}`);
  }
  if (student.cohortNote) {
    lines.push(`- Cohort: ${student.cohortNote}`);
  }
  if (student.headline) {
    lines.push(`- Headline: ${student.headline}`);
  }
  if (student.researchQuestion) {
    lines.push(`- Research Question: ${student.researchQuestion}`);
  }
  if (student.skills.length > 0) {
    lines.push(`- Skills: ${student.skills.join(", ")}`);
  }

  const linkEntries = Object.entries(student.links).filter(([, v]) => Boolean(v));
  if (linkEntries.length > 0) {
    lines.push(
      `- Links: ${linkEntries.map(([k, v]) => `${k}: ${v}`).join(" | ")}`
    );
  }

  if (student.projects.length > 0) {
    lines.push("- Projects:");
    for (const p of student.projects) {
      const badge = p.roleBadge ? ` (${p.roleBadge})` : "";
      lines.push(`  - **${p.title}**${badge}: ${p.description}`);
      if (p.metricsHighlight) {
        lines.push(`    - Metrics: ${p.metricsHighlight}`);
      }
      if (p.skills.length > 0) {
        lines.push(`    - Tech/Methods: ${p.skills.join(", ")}`);
      }
      const urls = [
        p.repoUrl ? `Repo: ${p.repoUrl}` : null,
        p.paperUrl ? `Paper: ${p.paperUrl}` : null,
        p.demoUrl ? `Demo: ${p.demoUrl}` : null,
      ].filter(Boolean);
      if (urls.length > 0) {
        lines.push(`    - References: ${urls.join(" | ")}`);
      }
    }
  }

  return lines.join("\n");
}

export async function GET() {
  const siteUrl = getSiteUrl();
  const students = await getAllPublicProfiles();

  const header = [
    "# Buildemics Student Public Directory — Full Research Digest",
    "",
    `> Complete single-fetch Markdown digest of all ${students.length} publicly consented student researchers on Buildemics (${siteUrl}). Verified Buildemics Researchers are listed first.`,
    "",
  ].join("\n");

  const body = students
    .map((student) => renderStudentSection(student, siteUrl))
    .join("\n\n---\n\n");

  return new NextResponse(`${header}${body}\n`, {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

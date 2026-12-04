import type { MetadataRoute } from "next";
import { getAllPublicProfiles } from "@/lib/search";
import { getSiteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const publicStudents = await getAllPublicProfiles();

  return [
    {
      url: siteUrl,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1.0,
    },
    ...publicStudents.map((student) => ({
      url: `${siteUrl}/students/${student.slug}`,
      lastModified: new Date(student.updatedAt),
      changeFrequency: "weekly" as const,
      priority: student.isBuildemicsResearcher ? 0.9 : 0.8,
    })),
  ];
}

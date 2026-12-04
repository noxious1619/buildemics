import type { Metadata } from "next";
import { getSession } from "@/lib/auth";
import { getPublicDirectoryData } from "@/lib/search";
import { PublicNavbar } from "@/components/layout/PublicNavbar";
import { Footer } from "@/components/layout/Footer";
import { DirectoryExplorer } from "@/components/directory/DirectoryExplorer";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Buildemics — Student Public Research Directory",
  description:
    "Explore independent high-school and middle-school research investigations, technical prototypes, and 10-week PhD-mentored Buildemics cohorts.",
};

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const subject = typeof sp.subject === "string" ? sp.subject : "";
  const gradeStr = typeof sp.grade === "string" ? sp.grade : "";
  const parsedGrade =
    gradeStr && !Number.isNaN(Number(gradeStr)) ? Number(gradeStr) : undefined;
  const skill = typeof sp.skill === "string" ? sp.skill : "";
  const researchersOnly =
    sp.researchersOnly === "true" || sp.researchersOnly === "1";

  const [initialData, session] = await Promise.all([
    getPublicDirectoryData({
      q,
      subject,
      grade: parsedGrade,
      skill,
      researchersOnly,
    }),
    getSession(),
  ]);

  const navUser = session
    ? {
        name: session.name,
        initials: session.initials,
        role: session.role,
        profileSlug: session.profile?.slug ?? null,
        publicConsent: session.profile?.publicConsent ?? false,
      }
    : null;

  return (
    <div className="flex min-h-screen flex-col bg-chalk">
      <PublicNavbar user={navUser} activeRoute="directory" />
      <main className="flex-1">
        <DirectoryExplorer
          initialData={initialData}
          initialQuery={{
            q,
            subject,
            grade: gradeStr,
            skill,
            researchersOnly,
          }}
        />
      </main>
      <Footer />
    </div>
  );
}

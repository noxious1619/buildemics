import type { Metadata } from "next";
import Link from "next/link";
import { ensureStudentProfile, requirePageSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sanitizeLinks } from "@/lib/privacy";
import { AuthenticatedNavbar } from "@/components/layout/AuthenticatedNavbar";
import { Footer } from "@/components/layout/Footer";
import {
  StudentDashboardClient,
  type OwnerProfileInitial,
} from "@/components/dashboard/StudentDashboardClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Student Dashboard",
};

export default async function DashboardPage() {
  const session = await requirePageSession();

  const ensured = await ensureStudentProfile(session.userId);
  const profile = ensured
    ? await prisma.studentProfile.findUnique({
        where: { id: ensured.id },
        include: {
          user: { select: { email: true } },
          projects: { orderBy: { sortOrder: "asc" } },
          uploads: { orderBy: { createdAt: "desc" } },
        },
      })
    : null;

  const initialProfile: OwnerProfileInitial | null = profile
    ? {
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
        projects: profile.projects.map((p) => ({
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
      }
    : null;

  return (
    <div className="flex min-h-screen flex-col bg-chalk">
      <AuthenticatedNavbar
        variant="authenticated"
        activeRoute="dashboard"
        user={{
          name: session.name,
          initials: initialProfile?.initials ?? session.initials,
          role: session.role,
          profileSlug: initialProfile?.slug ?? null,
          publicConsent: initialProfile?.publicConsent ?? false,
        }}
      />

      <main className="flex-1">
        {initialProfile ? (
          <StudentDashboardClient initialProfile={initialProfile} />
        ) : (
          <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6 lg:px-8">
            <div className="hairline-border shadow-card rounded-3xl bg-white p-6 sm:p-8">
              <p className="text-eyebrow text-spark">ADMIN ACCOUNT</p>
              <h1 className="text-page-h1 mt-1 text-ink">
                Signed in as {session.name}
              </h1>
              <p className="mt-2 text-sm text-muted">
                Admin accounts manage verified Buildemics Researcher badges rather
                than personal student profiles.
              </p>
              <Link
                href="/admin"
                className="mt-4 inline-flex rounded-full bg-pill-cta px-5 py-2 text-sm font-semibold text-white"
              >
                Open Admin Verification Panel →
              </Link>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

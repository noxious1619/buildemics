import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  EyeOff,
  FileText,
  GraduationCap,
  Mail,
} from "lucide-react";
import { getSession } from "@/lib/auth";
import { buildStudentPersonJsonLd, serializeJsonLdSafe } from "@/lib/jsonld";
import { getPublicProfileBySlug } from "@/lib/search";
import { getSiteUrl } from "@/lib/site";
import { PublicNavbar } from "@/components/layout/PublicNavbar";
import { Footer } from "@/components/layout/Footer";
import { OrbitalGradientBox } from "@/components/layout/OrbitalGradientBox";
import { MonogramAvatar } from "@/components/ui/MonogramAvatar";
import { ButtonSecondaryPill } from "@/components/ui/ButtonPill";
import {
  ShareOgWidget,
  ShareProfileButton,
} from "@/components/profile/ShareOgWidget";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const student = await getPublicProfileBySlug(slug);

  if (!student) {
    return {
      title: { absolute: "Profile Unavailable | Buildemics" },
      robots: { index: false, follow: false },
      openGraph: { images: [] },
      twitter: { images: [] },
    };
  }

  const siteUrl = getSiteUrl();
  const canonicalUrl = `${siteUrl}/students/${student.slug}`;
  const description =
    student.headline ||
    student.researchQuestion ||
    `${student.fullName} — ${student.primarySubject}`;

  return {
    title: `${student.fullName} — ${student.primarySubject}`,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      type: "profile",
      url: canonicalUrl,
      title: `${student.fullName} · Buildemics Student Researcher`,
      description,
      images: [
        {
          url: `${canonicalUrl}/opengraph-image`,
          width: 1200,
          height: 630,
          alt: `${student.fullName} — Buildemics Research Profile`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${student.fullName} · Buildemics Student Researcher`,
      description,
      images: [`${canonicalUrl}/opengraph-image`],
    },
  };
}

export default async function StudentProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [student, session] = await Promise.all([
    getPublicProfileBySlug(slug),
    getSession(),
  ]);

  if (!student) {
    notFound();
  }

  const siteUrl = getSiteUrl();
  const canonicalUrl = `${siteUrl}/students/${student.slug}`;
  const displayPath = `${siteUrl.replace(/^https?:\/\//, "")}/students/${student.slug}`;
  const personJsonLd = buildStudentPersonJsonLd(student, siteUrl);

  const navUser = session
    ? {
        name: session.name,
        initials: session.initials,
        role: session.role,
        profileSlug: session.profile?.slug ?? null,
        publicConsent: session.profile?.publicConsent ?? false,
      }
    : null;

  const metaItems: string[] = [];
  if (student.grade !== null) metaItems.push(`Grade ${student.grade}`);
  if (student.school) metaItems.push(student.school);
  if (student.primarySubject) metaItems.push(student.primarySubject);

  const headerExternalLinks = [
    student.links.github
      ? { label: "GitHub", href: student.links.github }
      : null,
    student.projects.find((p) => p.paperUrl)?.paperUrl
      ? {
          label: "Research Paper",
          href: student.projects.find((p) => p.paperUrl)!.paperUrl!,
        }
      : null,
    student.links.portfolio
      ? { label: "Portfolio", href: student.links.portfolio }
      : null,
    student.links.scholar
      ? { label: "Scholar", href: student.links.scholar }
      : null,
    student.links.orcid ? { label: "ORCID", href: student.links.orcid } : null,
  ].filter((item): item is { label: string; href: string } => Boolean(item));

  const contactLinks = [
    student.links.orcid
      ? { label: "ORCID Researcher ID", href: student.links.orcid }
      : null,
    student.links.github
      ? { label: "GitHub Profile", href: student.links.github }
      : null,
    student.links.scholar
      ? { label: "Google Scholar", href: student.links.scholar }
      : null,
    student.links.portfolio
      ? { label: "Personal Portfolio", href: student.links.portfolio }
      : null,
  ].filter((item): item is { label: string; href: string } => Boolean(item));

  return (
    <div className="flex min-h-screen flex-col bg-chalk">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLdSafe(personJsonLd),
        }}
      />

      <PublicNavbar user={navUser} activeRoute="directory" />

      <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {/* Sub-Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-2 text-xs">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 font-medium text-muted transition-colors hover:text-spark"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Directory</span>
          </Link>
          <span aria-hidden="true" className="text-muted/60">
            /
          </span>
          <span className="truncate font-semibold text-ink">
            {student.fullName}
          </span>
        </nav>

        {/* Profile Header Card */}
        <section
          aria-label="Student summary"
          className="hairline-border shadow-card rounded-3xl bg-white p-5 sm:p-8"
        >
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
            <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-start sm:gap-5">
              <MonogramAvatar
                initials={student.initials}
                name={student.fullName}
                size="xl"
                variant="lavender"
                className="h-14 w-14 text-lg sm:h-[72px] sm:w-[72px] sm:text-2xl"
              />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-page-h1 text-ink">{student.fullName}</h1>
                  {student.isBuildemicsResearcher && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-spark/15 bg-lavender px-3 py-0.5 text-xs font-semibold text-spark">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Buildemics Researcher</span>
                    </span>
                  )}
                </div>

                {metaItems.length > 0 && (
                  <p className="mt-1.5 text-xs leading-relaxed text-muted sm:text-sm">
                    {metaItems.join(" · ")}
                  </p>
                )}

                {student.headline && (
                  <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink/90">
                    {student.headline}
                  </p>
                )}
              </div>
            </div>

            {/* Right Action Cluster */}
            <div className="flex shrink-0 flex-col gap-3 lg:items-end">
              <div className="grid grid-cols-1 gap-2.5 sm:flex sm:flex-wrap sm:items-center">
                <ShareProfileButton canonicalUrl={canonicalUrl} />
                {student.links.resumeUrl && (
                  <ButtonSecondaryPill
                    href={student.links.resumeUrl}
                    size="sm"
                    className="w-full sm:w-auto"
                  >
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>View Resume PDF</span>
                  </ButtonSecondaryPill>
                )}
              </div>

              {headerExternalLinks.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  {headerExternalLinks.map((item) => (
                    <a
                      key={item.label}
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-full border border-black/[0.08] bg-chalk/70 px-3 py-1 text-xs font-medium text-ink transition-colors hover:border-spark/30 hover:bg-lavender hover:text-spark"
                    >
                      <span>{item.label}</span>
                      <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Main 2-Column Content */}
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          {/* Left 65% Column */}
          <div className="min-w-0 space-y-6 lg:col-span-8">
            {/* Luminous Research Question Callout */}
            {(student.researchQuestion || student.cohortNote) && (
              <OrbitalGradientBox as="section" className="p-6 sm:p-7">
                <p className="text-eyebrow text-white/80">RESEARCH QUESTION</p>
                <p className="mt-2 text-lg font-bold leading-snug tracking-tight text-white sm:text-2xl">
                  {student.researchQuestion || student.headline}
                </p>

                {student.cohortNote && (
                  <div className="glass-violet-inset mt-4 inline-flex max-w-full items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium text-white">
                    <GraduationCap
                      className="h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{student.cohortNote}</span>
                  </div>
                )}
              </OrbitalGradientBox>
            )}

            {/* Research & Projects */}
            <section aria-labelledby="projects-heading">
              <div className="flex items-baseline justify-between gap-2">
                <h2 id="projects-heading" className="text-section-h2 text-ink">
                  Research &amp; Projects
                </h2>
                <span className="text-xs font-medium text-muted">
                  {student.projects.length}{" "}
                  {student.projects.length === 1
                    ? "published investigation"
                    : "published investigations"}
                </span>
              </div>

              {student.projects.length === 0 ? (
                <div className="hairline-border shadow-card mt-4 rounded-2xl bg-white p-6 text-sm text-muted">
                  No individual projects listed yet.
                </div>
              ) : (
                <div className="mt-4 space-y-4">
                  {student.projects.map((project) => (
                    <article
                      key={project.id}
                      className="hairline-border shadow-card rounded-2xl bg-white p-5 sm:p-6"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <h3 className="text-base font-semibold leading-snug text-ink">
                          {project.title}
                        </h3>
                        {project.roleBadge && (
                          <span className="rounded-full bg-lavender px-2.5 py-0.5 text-xs font-semibold text-spark">
                            {project.roleBadge}
                          </span>
                        )}
                      </div>

                      <p className="mt-2.5 text-sm leading-relaxed text-muted">
                        {project.description}
                      </p>

                      {project.metricsHighlight && (
                        <div className="mt-4 flex items-start gap-2 rounded-xl border border-spark/10 bg-lavender px-3.5 py-2.5 text-xs font-semibold text-deep">
                          <BarChart3
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-spark"
                            aria-hidden="true"
                          />
                          <span>{project.metricsHighlight}</span>
                        </div>
                      )}

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {project.skills.map((sk) => (
                            <span
                              key={sk}
                              className="rounded-full bg-lavender px-2.5 py-0.5 text-xs font-medium text-deep"
                            >
                              {sk}
                            </span>
                          ))}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {project.paperUrl && (
                            <a
                              href={project.paperUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-full border border-black/[0.08] bg-white px-3 py-1 text-xs font-semibold text-ink transition-colors hover:border-spark/30 hover:bg-lavender hover:text-spark"
                            >
                              <span>Read Preprint</span>
                              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                            </a>
                          )}
                          {project.repoUrl && (
                            <a
                              href={project.repoUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-full border border-black/[0.08] bg-white px-3 py-1 text-xs font-semibold text-ink transition-colors hover:border-spark/30 hover:bg-lavender hover:text-spark"
                            >
                              <span>GitHub Repo</span>
                              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                            </a>
                          )}
                          {project.demoUrl && (
                            <a
                              href={project.demoUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-full border border-black/[0.08] bg-white px-3 py-1 text-xs font-semibold text-ink transition-colors hover:border-spark/30 hover:bg-lavender hover:text-spark"
                            >
                              <span>Live Demo</span>
                              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                            </a>
                          )}
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Right 35% Sticky Sidebar */}
          <aside className="min-w-0 space-y-6 lg:sticky lg:top-24 lg:col-span-4 lg:self-start">
            {/* Skills & Tools */}
            <section
              aria-labelledby="skills-heading"
              className="hairline-border shadow-card rounded-2xl bg-white p-5"
            >
              <h2 id="skills-heading" className="text-eyebrow text-muted">
                SKILLS &amp; TOOLS
              </h2>
              {student.skills.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {student.skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-full bg-lavender px-3 py-1 text-xs font-semibold text-deep"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-xs text-muted">
                  No skills tagged yet.
                </p>
              )}
            </section>

            {/* Contact & Privacy */}
            <section
              aria-labelledby="contact-privacy-heading"
              className="hairline-border shadow-card rounded-2xl bg-white p-5"
            >
              <h2
                id="contact-privacy-heading"
                className="text-eyebrow text-muted"
              >
                CONTACT &amp; PRIVACY
              </h2>

              <div className="mt-3 space-y-2.5">
                {contactLinks.map((item) => (
                  <a
                    key={item.label}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between rounded-xl border border-black/[0.08] bg-chalk/60 px-3.5 py-2.5 text-xs font-semibold text-ink transition-colors hover:border-spark/30 hover:bg-lavender hover:text-spark"
                  >
                    <span>{item.label}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                ))}

                {student.email ? (
                  <a
                    href={`mailto:${student.email}`}
                    className="flex items-center gap-2.5 rounded-xl border border-spark/15 bg-lavender px-3.5 py-2.5 text-xs font-semibold text-deep transition-colors hover:bg-lavender/80"
                  >
                    <Mail className="h-4 w-4 shrink-0 text-spark" aria-hidden="true" />
                    <span className="truncate">{student.email}</span>
                  </a>
                ) : (
                  <div className="flex items-start gap-2.5 rounded-xl border border-black/[0.06] bg-chalk/70 px-3.5 py-2.5 text-xs text-muted">
                    <EyeOff className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Direct email hidden by student privacy settings.</span>
                  </div>
                )}
              </div>
            </section>

            {/* Social Share Preview (Open Graph) */}
            <ShareOgWidget
              fullName={student.fullName}
              initials={student.initials}
              isBuildemicsResearcher={student.isBuildemicsResearcher}
              researchFocus={student.researchQuestion || student.headline}
              skills={student.skills}
              canonicalUrl={canonicalUrl}
              displayPath={displayPath}
            />
          </aside>
        </div>
      </main>

      <Footer />
    </div>
  );
}

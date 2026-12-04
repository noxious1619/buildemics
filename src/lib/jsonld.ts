import type { PublicProfileDTO } from "@/lib/privacy";

export function buildStudentPersonJsonLd(
  student: PublicProfileDTO,
  siteUrl: string
) {
  const canonicalUrl = `${siteUrl}/students/${student.slug}`;
  const sameAs = [
    student.links.github,
    student.links.portfolio,
    student.links.scholar,
    student.links.orcid,
  ].filter((url): url is string => Boolean(url));

  const person: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": canonicalUrl,
    name: student.fullName,
    url: canonicalUrl,
    description: student.headline || student.researchQuestion || student.primarySubject,
    knowsAbout: Array.from(
      new Set([student.primarySubject, ...student.skills].filter(Boolean))
    ),
  };

  if (student.school) {
    person.affiliation = {
      "@type": "EducationalOrganization",
      name: student.school,
    };
  }

  if (student.email) {
    person.email = student.email;
  }

  if (sameAs.length > 0) {
    person.sameAs = sameAs;
  }

  if (student.isBuildemicsResearcher) {
    person.award = "Verified Buildemics Researcher";
    person.hasCredential = {
      "@type": "EducationalOccupationalCredential",
      name: "Buildemics Researcher",
      credentialCategory: "PhD-Mentored Student Research Programme",
      recognizedBy: {
        "@type": "Organization",
        name: "Buildemics",
        url: siteUrl,
      },
    };
  }

  if (student.projects.length > 0) {
    person.mainEntityOfPage = student.projects.map((project) => ({
      "@type": "CreativeWork",
      name: project.title,
      description: project.description,
      ...(project.paperUrl || project.repoUrl || project.demoUrl
        ? { url: project.paperUrl || project.repoUrl || project.demoUrl }
        : {}),
    }));
  }

  return person;
}

export function serializeJsonLdSafe(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

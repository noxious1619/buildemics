import React from "react";
import Link from "next/link";
import { ArrowUpRight, CheckCircle2 } from "lucide-react";
import { MonogramAvatar } from "@/components/ui/MonogramAvatar";
import type { PublicProfileDTO } from "@/lib/privacy";

interface StudentDirectoryCardProps {
  student: PublicProfileDTO;
}

export function StudentDirectoryCard({ student }: StudentDirectoryCardProps) {
  const visibleSkills = student.skills.slice(0, 3);
  const extraSkillsCount = Math.max(0, student.skills.length - visibleSkills.length);

  const metaParts: string[] = [];
  if (student.grade !== null) {
    metaParts.push(`Grade ${student.grade}`);
  }
  if (student.school) {
    metaParts.push(student.school);
  }
  const metaLine = metaParts.join(" · ");

  return (
    <Link
      href={`/students/${student.slug}`}
      className="group hairline-border shadow-card hover:shadow-card-hover flex h-full min-w-0 flex-col justify-between rounded-2xl bg-white p-5 transition-all duration-150 hover:border-spark/25"
    >
      <div className="min-w-0">
        {/* Header: Monogram + Name + Grade/School */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <MonogramAvatar
              initials={student.initials}
              name={student.fullName}
              size="md"
              variant="lavender"
            />
            <div className="min-w-0">
              <h3 className="truncate text-base font-semibold leading-snug tracking-[-0.01em] text-ink group-hover:text-spark">
                {student.fullName}
              </h3>
              {metaLine && (
                <p className="mt-0.5 line-clamp-2 text-xs leading-snug text-muted">
                  {metaLine}
                </p>
              )}
            </div>
          </div>

          <ArrowUpRight
            className="mt-0.5 h-4 w-4 shrink-0 text-muted transition-colors group-hover:text-spark sm:hidden"
            aria-hidden="true"
          />
        </div>

        {/* Verified Badge */}
        {student.isBuildemicsResearcher && (
          <div className="mt-3">
            <span className="inline-flex items-center gap-1 rounded-full border border-spark/15 bg-lavender px-2.5 py-0.5 text-xs font-semibold text-spark">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Buildemics Researcher</span>
            </span>
          </div>
        )}

        {/* Headline Summary */}
        <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-muted">
          {student.headline || student.primarySubject}
        </p>
      </div>

      {/* Footer: Skills + Arrow */}
      <div className="mt-4 flex items-end justify-between gap-2 pt-2">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          {visibleSkills.map((skill) => (
            <span
              key={skill}
              className="rounded-full bg-lavender px-2.5 py-0.5 text-xs font-medium text-deep"
            >
              {skill}
            </span>
          ))}
          {extraSkillsCount > 0 && (
            <span className="rounded-full bg-chalk px-2 py-0.5 text-xs font-medium text-muted">
              +{extraSkillsCount}
            </span>
          )}
        </div>

        <ArrowUpRight
          className="hidden h-4 w-4 shrink-0 text-muted transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-spark sm:block"
          aria-hidden="true"
        />
      </div>
    </Link>
  );
}

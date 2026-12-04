"use client";

import React, { useRef } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle2 } from "lucide-react";
import { OrbitalGradientBox } from "@/components/layout/OrbitalGradientBox";
import { MonogramAvatar } from "@/components/ui/MonogramAvatar";
import type { PublicProfileDTO } from "@/lib/privacy";

interface FeaturedBandProps {
  featured: PublicProfileDTO[];
}

export function FeaturedBand({ featured }: FeaturedBandProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);

  if (featured.length === 0) {
    return null;
  }

  function scrollTrack(direction: "prev" | "next") {
    const el = trackRef.current;
    if (!el) return;
    const distance = Math.max(260, Math.round(el.clientWidth * 0.8));
    el.scrollBy({
      left: direction === "next" ? distance : -distance,
      behavior: "smooth",
    });
  }

  return (
    <OrbitalGradientBox as="section" className="p-5 sm:p-7">
      {/* Band Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-section-h2 text-white">
            Featured Buildemics Researchers
          </h2>
          <p className="mt-1 text-xs text-white/85 sm:text-sm">
            Verified alumni from 10-week PhD-mentored research programmes.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 lg:hidden">
            <button
              type="button"
              onClick={() => scrollTrack("prev")}
              aria-label="Scroll featured researchers left"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white transition-colors hover:bg-white/20"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => scrollTrack("next")}
              aria-label="Scroll featured researchers right"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white transition-colors hover:bg-white/20"
            >
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-semibold text-white">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {featured.length} Verified
              <span className="hidden sm:inline"> Alumni</span>
            </span>
          </span>
        </div>
      </div>

      {/* Responsive Carousel (< lg) + 4-Up Grid (lg+) */}
      <div
        ref={trackRef}
        className="no-scrollbar mt-5 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-1 lg:grid lg:grid-cols-4 lg:overflow-visible lg:pb-0"
      >
        {featured.slice(0, 4).map((student) => (
          <Link
            key={student.slug}
            href={`/students/${student.slug}`}
            className="glass-violet-card group flex w-[82%] shrink-0 snap-start flex-col justify-between rounded-2xl p-4 transition-all duration-150 hover:bg-[#2F1AA3]/45 sm:w-[47%] lg:w-auto"
          >
            <div className="min-w-0">
              {/* Avatar + Name + Meta */}
              <div className="flex items-start gap-3">
                <MonogramAvatar
                  initials={student.initials}
                  name={student.fullName}
                  size="md"
                  variant="white"
                />
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-semibold text-white group-hover:underline">
                    {student.fullName}
                  </h3>
                  <p className="mt-0.5 text-xs leading-snug text-white/80">
                    {student.grade !== null ? `Grade ${student.grade} · ` : ""}
                    {student.primarySubject}
                  </p>
                </div>
              </div>

              {/* Glass Badge */}
              <div className="mt-3">
                <span className="inline-flex items-center gap-1 rounded-full border border-white/25 bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  <span>Buildemics Researcher</span>
                </span>
              </div>

              {/* Bio Headline */}
              <p className="mt-3 line-clamp-3 text-xs leading-relaxed text-white/90">
                {student.headline || student.primarySubject}
              </p>
            </div>

            {/* Research Focus Inset */}
            <div className="glass-violet-inset mt-4 rounded-xl p-3">
              <p className="text-[11px] font-medium text-white/75">
                Research focus
              </p>
              <p className="mt-1 line-clamp-3 text-xs font-medium leading-snug text-white">
                {student.researchQuestion || student.headline}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </OrbitalGradientBox>
  );
}

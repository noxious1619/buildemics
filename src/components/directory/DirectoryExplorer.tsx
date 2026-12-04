"use client";

import React, { useEffect, useRef, useState } from "react";
import { CheckCircle2, Search, Sparkles, X } from "lucide-react";
import { ButtonSecondaryPill } from "@/components/ui/ButtonPill";
import { ToggleSwitch } from "@/components/ui/ToggleSwitch";
import { FeaturedBand } from "@/components/directory/FeaturedBand";
import { StudentDirectoryCard } from "@/components/directory/StudentDirectoryCard";
import type { DirectoryResponsePayload } from "@/lib/search";

const EXAMPLE_QUERIES = [
  "climate research",
  "EEG & robotics",
  "agricultural AI",
  "biotech & health",
];

interface DirectoryExplorerProps {
  initialData: DirectoryResponsePayload;
  initialQuery?: {
    q: string;
    subject: string;
    grade: string;
    skill: string;
    researchersOnly: boolean;
  };
}

export function DirectoryExplorer({
  initialData,
  initialQuery,
}: DirectoryExplorerProps) {
  const [data, setData] = useState<DirectoryResponsePayload>(initialData);

  const [q, setQ] = useState(initialQuery?.q ?? "");
  const [subject, setSubject] = useState(initialQuery?.subject ?? "");
  const [grade, setGrade] = useState(initialQuery?.grade ?? "");
  const [skill, setSkill] = useState(initialQuery?.skill ?? "");
  const [researchersOnly, setResearchersOnly] = useState(
    initialQuery?.researchersOnly ?? false
  );

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [retryToken, setRetryToken] = useState(0);

  const didMountRef = useRef(false);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const immediateNextFetchRef = useRef(false);

  const hasActiveFilters = Boolean(
    q.trim() || subject || grade || skill || researchersOnly
  );

  useEffect(() => {
    // Hydrate directly from SSR initialData without firing a duplicate mount fetch
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    const delay = immediateNextFetchRef.current ? 0 : 200;
    immediateNextFetchRef.current = false;

    debounceTimerRef.current = setTimeout(async () => {
      if (abortRef.current) {
        abortRef.current.abort();
      }
      const controller = new AbortController();
      abortRef.current = controller;

      setIsLoading(true);
      setErrorMessage(null);

      try {
        const params = new URLSearchParams();
        if (q.trim()) params.set("q", q.trim());
        if (subject) params.set("subject", subject);
        if (grade) params.set("grade", grade);
        if (skill) params.set("skill", skill);
        if (researchersOnly) params.set("researchersOnly", "true");

        const queryString = params.toString();
        const url = queryString ? `/api/directory?${queryString}` : "/api/directory";

        const res = await fetch(url, {
          signal: controller.signal,
          cache: "no-store",
        });

        if (!res.ok) {
          throw new Error("Directory request failed.");
        }

        const nextData: DirectoryResponsePayload = await res.json();
        setData(nextData);
      } catch (err) {
        if ((err as Error).name === "AbortError") {
          return;
        }
        setErrorMessage("Unable to refresh directory results right now.");
      } finally {
        if (abortRef.current === controller) {
          setIsLoading(false);
        }
      }
    }, delay);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [q, subject, grade, skill, researchersOnly, retryToken]);

  function resetAllFilters() {
    immediateNextFetchRef.current = true;
    setQ("");
    setSubject("");
    setGrade("");
    setSkill("");
    setResearchersOnly(false);
  }

  function applyExampleChip(example: string) {
    immediateNextFetchRef.current = true;
    setQ(example);
  }

  return (
    <div className="w-full overflow-x-hidden">
      {/* Editorial Split Hero Band */}
      <section className="border-b border-black/[0.06] bg-white">
        <div className="mx-auto grid max-w-[1200px] gap-8 px-4 py-8 sm:px-6 sm:py-11 lg:grid-cols-12 lg:items-center lg:gap-10 lg:px-8">
          {/* Left: Eyebrow, H1, Search Bar & Example Chips */}
          <div className="min-w-0 lg:col-span-8">
            <span className="inline-flex items-center rounded-full border border-spark/15 bg-lavender px-3 py-1 text-xs font-semibold text-spark">
              Grades 6–12 · Public Research Directory
            </span>

            <h1 className="text-hero-h1 mt-4 text-ink">
              Real research, built in{" "}
              <span className="text-spark">high school.</span>
            </h1>

            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
              Explore independent investigations, technical prototypes, and 10-week
              PhD-mentored Buildemics cohorts.
            </p>

            {/* Compact Mobile Stats Strip */}
            <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl border border-black/[0.08] bg-chalk/60 px-3 py-2 text-xs md:hidden">
              <span className="font-semibold text-ink">
                {data.totalPublic} Researchers
              </span>
              <span aria-hidden="true" className="text-muted">
                ·
              </span>
              <span className="font-semibold text-spark">
                {data.featured.length} Buildemics Alumni
              </span>
              <span aria-hidden="true" className="text-muted">
                ·
              </span>
              <span className="text-muted">Grades 8–12</span>
            </div>

            {/* Search Input */}
            <div className="relative mt-5">
              <Search
                className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Search student research by topic, skill, subject, or grade"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder='Try "students who did climate research" or search by skill, subject, grade...'
                className="h-12 w-full rounded-2xl border border-black/[0.12] bg-white pr-11 pl-11 text-sm text-ink shadow-xs transition-colors placeholder:text-muted/70 focus:border-spark focus:outline-none"
              />
              {isLoading ? (
                <Sparkles
                  className="absolute top-1/2 right-4 h-4 w-4 -translate-y-1/2 animate-pulse text-spark"
                  aria-label="Updating search results"
                />
              ) : q ? (
                <button
                  type="button"
                  onClick={() => {
                    immediateNextFetchRef.current = true;
                    setQ("");
                  }}
                  aria-label="Clear search query"
                  className="absolute top-1/2 right-3 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-muted transition-colors hover:bg-chalk hover:text-ink"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : null}
            </div>

            {/* Example Search Chips */}
            <div className="no-scrollbar mt-3 flex items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
              <span className="shrink-0 text-xs font-medium text-muted">
                Try:
              </span>
              {EXAMPLE_QUERIES.map((example) => {
                const active = q.trim().toLowerCase() === example.toLowerCase();
                return (
                  <button
                    key={example}
                    type="button"
                    onClick={() => applyExampleChip(example)}
                    className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                      active
                        ? "border-spark bg-lavender text-spark"
                        : "border-black/[0.08] bg-white text-muted hover:border-spark/30 hover:bg-lavender/50 hover:text-ink"
                    }`}
                  >
                    {example}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Directory Snapshot Card (Desktop) */}
          <aside
            aria-label="Directory Snapshot"
            className="hidden lg:col-span-4 lg:block"
          >
            <div className="hairline-border shadow-card rounded-2xl bg-white p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-ink">
                  Directory Snapshot
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-lavender px-2.5 py-0.5 text-xs font-semibold text-spark">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Public</span>
                </span>
              </div>

              <dl className="mt-4 space-y-3 border-b border-black/[0.06] pb-4">
                <div className="flex items-center justify-between">
                  <dt className="text-xs text-muted">Published Researchers</dt>
                  <dd className="text-lg font-bold text-ink">
                    {data.totalPublic}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-xs text-muted">PhD-Mentored Cohorts</dt>
                  <dd className="text-lg font-bold text-ink">
                    {data.featured.length}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-xs text-muted">Active Grades</dt>
                  <dd className="text-lg font-bold text-spark">8–12</dd>
                </div>
              </dl>

              <p className="mt-3 text-xs leading-relaxed text-muted">
                Verified Buildemics Researchers are pinned first across all
                searches.
              </p>
            </div>
          </aside>
        </div>
      </section>

      {/* Main Chalk Content */}
      <div className="mx-auto max-w-[1200px] space-y-8 px-4 py-7 sm:space-y-10 sm:px-6 sm:py-10 lg:px-8">
        {/* Featured Buildemics Researchers Band */}
        <FeaturedBand featured={data.featured} />

        {/* All Students Section */}
        <section aria-labelledby="all-students-heading">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="all-students-heading" className="text-section-h2 text-ink">
              All Students
            </h2>
            <p className="text-xs font-medium text-muted">
              Grades 6–12 Public Showcase
            </p>
          </div>

          {/* Filter Bar */}
          <div className="hairline-border mt-4 rounded-2xl bg-white p-3.5 shadow-xs">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap items-center gap-2.5">
                {/* Subject Filter */}
                <select
                  aria-label="Filter by subject"
                  value={subject}
                  onChange={(e) => {
                    immediateNextFetchRef.current = true;
                    setSubject(e.target.value);
                  }}
                  className="h-9 min-w-[140px] flex-1 rounded-xl border border-black/[0.10] bg-white px-3 text-xs font-medium text-ink focus:border-spark focus:outline-none sm:flex-none"
                >
                  <option value="">All Subjects</option>
                  {data.facets.subjects.map((subj) => (
                    <option key={subj} value={subj}>
                      {subj}
                    </option>
                  ))}
                </select>

                {/* Skill Filter */}
                <select
                  aria-label="Filter by skill"
                  value={skill}
                  onChange={(e) => {
                    immediateNextFetchRef.current = true;
                    setSkill(e.target.value);
                  }}
                  className="h-9 min-w-[130px] flex-1 rounded-xl border border-black/[0.10] bg-white px-3 text-xs font-medium text-ink focus:border-spark focus:outline-none sm:flex-none"
                >
                  <option value="">All Skills</option>
                  {data.facets.skills.map((sk) => (
                    <option key={sk} value={sk}>
                      {sk}
                    </option>
                  ))}
                </select>

                {/* Mobile Grade Dropdown */}
                <select
                  aria-label="Filter by grade"
                  value={grade}
                  onChange={(e) => {
                    immediateNextFetchRef.current = true;
                    setGrade(e.target.value);
                  }}
                  className="h-9 min-w-[110px] rounded-xl border border-black/[0.10] bg-white px-3 text-xs font-medium text-ink focus:border-spark focus:outline-none md:hidden"
                >
                  <option value="">All Grades</option>
                  {data.facets.grades.map((gr) => (
                    <option key={gr} value={String(gr)}>
                      Grade {gr}
                    </option>
                  ))}
                </select>

                {/* Desktop Grade Pills */}
                <div
                  role="group"
                  aria-label="Filter by grade"
                  className="hidden items-center gap-1.5 md:flex"
                >
                  <button
                    type="button"
                    onClick={() => {
                      immediateNextFetchRef.current = true;
                      setGrade("");
                    }}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                      grade === ""
                        ? "bg-spark text-white"
                        : "border border-black/[0.08] bg-white text-muted hover:text-ink"
                    }`}
                  >
                    All
                  </button>
                  {data.facets.grades.map((gr) => {
                    const active = grade === String(gr);
                    return (
                      <button
                        key={gr}
                        type="button"
                        onClick={() => {
                          immediateNextFetchRef.current = true;
                          setGrade(active ? "" : String(gr));
                        }}
                        className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                          active
                            ? "bg-spark text-white"
                            : "border border-black/[0.08] bg-white text-muted hover:text-ink"
                        }`}
                      >
                        Gr {gr}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Buildemics Researchers Only Toggle */}
              <div className="flex items-center justify-between gap-3 border-t border-black/[0.06] pt-2.5 lg:border-t-0 lg:pt-0">
                <label
                  htmlFor="researchers-only-switch"
                  className="cursor-pointer text-xs font-semibold text-ink"
                >
                  Buildemics Researchers only
                </label>
                <ToggleSwitch
                  id="researchers-only-switch"
                  checked={researchersOnly}
                  onChange={(next) => {
                    immediateNextFetchRef.current = true;
                    setResearchersOnly(next);
                  }}
                />
              </div>
            </div>
          </div>

          {/* Result Count & Ordering Strip */}
          <div
            aria-live="polite"
            className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted"
          >
            <div className="flex items-center gap-3">
              <span>
                Showing <strong className="text-ink">{data.students.length}</strong>{" "}
                of <strong className="text-ink">{data.totalPublic}</strong> students
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="font-semibold text-spark hover:underline"
                >
                  Clear filters
                </button>
              )}
            </div>
            <span>Verified Buildemics Researchers pinned first</span>
          </div>

          {/* Error Strip */}
          {errorMessage && (
            <div
              role="alert"
              className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-warning-bg px-4 py-3 text-xs font-medium text-warning"
            >
              <span>{errorMessage}</span>
              <button
                type="button"
                onClick={() => {
                  immediateNextFetchRef.current = true;
                  setRetryToken((n) => n + 1);
                }}
                className="rounded-full bg-white px-3 py-1 font-semibold text-ink shadow-xs hover:bg-chalk"
              >
                Retry
              </button>
            </div>
          )}

          {/* Directory Grid / Loading / Empty State */}
          {isLoading ? (
            <div
              aria-label="Loading student profiles"
              className="mt-5 grid gap-5 md:grid-cols-2 lg:grid-cols-3"
            >
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="hairline-border h-[212px] animate-pulse rounded-2xl bg-white p-5"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-lavender" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 w-32 rounded bg-chalk" />
                      <div className="h-3 w-44 rounded bg-chalk" />
                    </div>
                  </div>
                  <div className="mt-5 space-y-2">
                    <div className="h-3 w-full rounded bg-chalk" />
                    <div className="h-3 w-4/5 rounded bg-chalk" />
                  </div>
                </div>
              ))}
            </div>
          ) : data.students.length === 0 ? (
            <div className="hairline-border shadow-card mt-5 flex flex-col items-center justify-center rounded-2xl bg-white px-6 py-12 text-center">
              <p className="text-base font-semibold text-ink">
                No students match those filters
              </p>
              <p className="mt-1 max-w-md text-xs text-muted">
                Try clearing a subject or grade filter, or searching with broader
                research keywords.
              </p>
              <ButtonSecondaryPill
                onClick={resetAllFilters}
                size="sm"
                className="mt-4"
              >
                Reset all filters
              </ButtonSecondaryPill>
            </div>
          ) : (
            <div className="mt-5 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {data.students.map((student) => (
                <StudentDirectoryCard key={student.slug} student={student} />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

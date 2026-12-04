"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, CheckCircle2, Lock, Search } from "lucide-react";
import { MonogramAvatar } from "@/components/ui/MonogramAvatar";
import { ToggleSwitch } from "@/components/ui/ToggleSwitch";
import { useToast } from "@/components/ui/ToastProvider";

export interface AdminStudentRow {
  id: string;
  slug: string;
  fullName: string;
  initials: string;
  grade: number | null;
  school: string | null;
  showSchool: boolean;
  primarySubject: string;
  headline: string;
  publicConsent: boolean;
  isBuildemicsResearcher: boolean;
  cohortNote: string | null;
  updatedAt: string;
}

type FilterTab = "all" | "verified" | "unverified";

export function AdminDashboardClient({
  initialStudents,
}: {
  initialStudents: AdminStudentRow[];
}) {
  const { showToast } = useToast();
  const [students, setStudents] = useState<AdminStudentRow[]>(initialStudents);
  const [query, setQuery] = useState("");
  const [filterTab, setFilterTab] = useState<FilterTab>("all");
  const [togglingIds, setTogglingIds] = useState<Record<string, boolean>>({});

  const kpis = useMemo(
    () => ({
      total: students.length,
      verified: students.filter((s) => s.isBuildemicsResearcher).length,
      public: students.filter((s) => s.publicConsent).length,
    }),
    [students]
  );

  const visibleStudents = useMemo(() => {
    const q = query.trim().toLowerCase();
    return students.filter((s) => {
      if (filterTab === "verified" && !s.isBuildemicsResearcher) return false;
      if (filterTab === "unverified" && s.isBuildemicsResearcher) return false;
      if (q) {
        const hay = `${s.fullName} ${s.school ?? ""} ${s.primarySubject} ${s.headline}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [students, query, filterTab]);

  async function handleBadgeToggle(student: AdminStudentRow, nextVal: boolean) {
    setTogglingIds((prev) => ({ ...prev, [student.id]: true }));
    try {
      const res = await fetch(`/api/admin/students/${student.id}/badge`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isBuildemicsResearcher: nextVal }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(
          data?.error?.message ?? "Unable to update researcher badge.",
          "error"
        );
        return;
      }

      setStudents((prev) =>
        prev.map((row) =>
          row.id === student.id
            ? { ...row, isBuildemicsResearcher: Boolean(data.isBuildemicsResearcher) }
            : row
        )
      );

      showToast(
        nextVal
          ? `Updated Buildemics Researcher badge for ${student.fullName} — directory order refreshed.`
          : `Removed Buildemics Researcher badge for ${student.fullName} — directory order refreshed.`,
        "success"
      );
    } catch {
      showToast("Network error updating researcher badge.", "error");
    } finally {
      setTogglingIds((prev) => {
        const next = { ...prev };
        delete next[student.id];
        return next;
      });
    }
  }

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-6 sm:px-6 sm:py-9 lg:px-8">
      {/* Header + 3 KPI Tiles */}
      <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
        <div>
          <p className="text-eyebrow text-spark">
            COHORT VERIFICATION · DIRECTORY PRIORITY
          </p>
          <h1 className="text-page-h1 mt-1.5 text-ink">
            Researcher <span className="text-spark">Verification</span>
          </h1>
          <p className="mt-1.5 max-w-xl text-sm text-muted">
            Toggle the Buildemics Researcher badge for programme alumni.
            Verified profiles automatically pin first in the public directory.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2.5 sm:gap-4 lg:min-w-[420px]">
          <div className="hairline-border shadow-card rounded-2xl bg-white p-3.5 sm:p-4">
            <p className="text-xl font-bold text-ink sm:text-2xl">{kpis.total}</p>
            <p className="mt-0.5 text-[11px] font-medium text-muted sm:text-xs">
              <span className="sm:hidden">Total</span>
              <span className="hidden sm:inline">Total Profiles</span>
            </p>
          </div>
          <div className="shadow-card rounded-2xl bg-buildemics-gradient p-3.5 text-white sm:p-4">
            <p className="text-xl font-bold sm:text-2xl">{kpis.verified}</p>
            <p className="mt-0.5 text-[11px] font-medium text-white/85 sm:text-xs">
              <span className="sm:hidden">Researchers</span>
              <span className="hidden sm:inline">Buildemics Researchers</span>
            </p>
          </div>
          <div className="hairline-border shadow-card rounded-2xl bg-white p-3.5 sm:p-4">
            <p className="text-xl font-bold text-ink sm:text-2xl">{kpis.public}</p>
            <p className="mt-0.5 text-[11px] font-medium text-muted sm:text-xs">
              <span className="sm:hidden">Public</span>
              <span className="hidden sm:inline">Publicly Consented</span>
            </p>
          </div>
        </div>
      </div>

      {/* Search & Segmented Tabs */}
      <div className="hairline-border shadow-card mt-6 flex flex-col gap-3 rounded-2xl bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-md">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Filter students by name, school, or subject"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by student name, school, or subject..."
            className="h-10 w-full rounded-xl border border-black/[0.10] bg-chalk/40 pr-3.5 pl-10 text-xs text-ink placeholder:text-muted/70 focus:border-spark focus:bg-white focus:outline-none sm:text-sm"
          />
        </div>

        <div
          role="tablist"
          aria-label="Verification status filter"
          className="grid grid-cols-3 rounded-full bg-lavender p-1 sm:inline-grid"
        >
          {(
            [
              { id: "all", label: `All (${kpis.total})` },
              { id: "verified", label: `Verified (${kpis.verified})` },
              {
                id: "unverified",
                label: `Unverified (${kpis.total - kpis.verified})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={filterTab === tab.id}
              onClick={() => setFilterTab(tab.id)}
              className={`rounded-full px-2 py-1.5 text-[11px] font-semibold transition-colors sm:px-3.5 sm:text-xs ${
                filterTab === tab.id
                  ? "bg-white text-spark shadow-xs"
                  : "text-muted hover:text-ink"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Desktop 5-Column Management Table */}
      <div className="hairline-border shadow-card mt-5 hidden overflow-hidden rounded-2xl bg-white md:block">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-black/[0.08] bg-chalk/50">
              <th className="text-eyebrow px-5 py-3.5 text-muted">STUDENT</th>
              <th className="text-eyebrow px-4 py-3.5 text-muted">
                RESEARCH FOCUS
              </th>
              <th className="text-eyebrow px-4 py-3.5 text-muted">
                PUBLIC CONSENT
              </th>
              <th className="text-eyebrow px-4 py-3.5 text-muted">
                BUILDEMICS RESEARCHER
              </th>
              <th className="text-eyebrow px-5 py-3.5 text-right text-muted">
                ACTION
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/[0.06]">
            {visibleStudents.map((student) => (
              <tr
                key={student.id}
                className="transition-colors hover:bg-chalk/30"
              >
                <td className="px-5 py-4">
                  <div className="flex items-center gap-3">
                    <MonogramAvatar
                      initials={student.initials}
                      name={student.fullName}
                      size="md"
                      variant="lavender"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink">
                        {student.fullName}
                      </p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted">
                        {student.grade !== null && (
                          <span>Grade {student.grade}</span>
                        )}
                        {student.showSchool ? (
                          student.school ? (
                            <span>· {student.school}</span>
                          ) : null
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-chalk px-2 py-0.5 text-[11px] font-medium text-muted">
                            <Lock className="h-3 w-3" aria-hidden="true" />
                            <span>School hidden</span>
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                </td>

                <td className="max-w-[290px] px-4 py-4">
                  <p className="line-clamp-2 text-xs leading-relaxed text-muted">
                    {student.headline || student.primarySubject}
                  </p>
                </td>

                <td className="px-4 py-4">
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      student.publicConsent
                        ? "bg-success-bg text-success"
                        : "bg-chalk text-muted"
                    }`}
                  >
                    {student.publicConsent ? "● Public" : "○ Private"}
                  </span>
                </td>

                <td className="px-4 py-4">
                  <div className="flex items-center gap-3">
                    <ToggleSwitch
                      checked={student.isBuildemicsResearcher}
                      loading={Boolean(togglingIds[student.id])}
                      onChange={(nextVal) => void handleBadgeToggle(student, nextVal)}
                      ariaLabel={`Toggle Buildemics Researcher badge for ${student.fullName}`}
                    />
                    {student.isBuildemicsResearcher ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-spark/15 bg-lavender px-2.5 py-0.5 text-xs font-semibold text-spark">
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        <span>Buildemics Researcher</span>
                      </span>
                    ) : (
                      <span className="text-xs font-medium text-muted">
                        Unverified
                      </span>
                    )}
                  </div>
                </td>

                <td className="px-5 py-4 text-right">
                  {student.publicConsent ? (
                    <Link
                      href={`/students/${student.slug}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-spark hover:underline"
                    >
                      <span>View</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  ) : (
                    <span className="text-xs font-medium text-muted">
                      Hidden
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {visibleStudents.length === 0 && (
          <div className="p-10 text-center text-sm text-muted">
            No student profiles match this filter.
          </div>
        )}
      </div>

      {/* Mobile Stacked Management Cards (< md) */}
      <div className="mt-5 space-y-3 md:hidden">
        {visibleStudents.map((student) => (
          <div
            key={student.id}
            className="hairline-border shadow-card rounded-2xl bg-white p-4"
          >
            <div className="flex items-start justify-between gap-2.5">
              <div className="flex min-w-0 items-start gap-3">
                <MonogramAvatar
                  initials={student.initials}
                  name={student.fullName}
                  size="md"
                  variant="lavender"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink">
                    {student.fullName}
                  </p>
                  <p className="mt-0.5 text-xs text-muted">
                    {student.grade !== null ? `Grade ${student.grade}` : ""}
                    {student.showSchool && student.school
                      ? ` · ${student.school}`
                      : !student.showSchool
                      ? " · 🔒 School hidden"
                      : ""}
                  </p>
                </div>
              </div>

              <span
                className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  student.publicConsent
                    ? "bg-success-bg text-success"
                    : "bg-chalk text-muted"
                }`}
              >
                {student.publicConsent ? "● Public" : "○ Private"}
              </span>
            </div>

            <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-muted">
              {student.headline || student.primarySubject}
            </p>

            <div className="mt-3 flex items-center justify-between gap-2 border-t border-black/[0.06] pt-3">
              <div className="flex items-center gap-2.5">
                {student.isBuildemicsResearcher ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-spark/15 bg-lavender px-2.5 py-0.5 text-[11px] font-semibold text-spark">
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    <span>Buildemics Researcher</span>
                  </span>
                ) : (
                  <span className="text-xs font-medium text-muted">
                    Researcher badge
                  </span>
                )}

                {student.publicConsent ? (
                  <Link
                    href={`/students/${student.slug}`}
                    className="inline-flex items-center gap-0.5 text-xs font-semibold text-spark hover:underline"
                  >
                    <span>View</span>
                    <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                  </Link>
                ) : (
                  <span className="text-xs text-muted">Hidden</span>
                )}
              </div>

              <ToggleSwitch
                checked={student.isBuildemicsResearcher}
                loading={Boolean(togglingIds[student.id])}
                onChange={(nextVal) => void handleBadgeToggle(student, nextVal)}
                ariaLabel={`Toggle Buildemics Researcher badge for ${student.fullName}`}
              />
            </div>
          </div>
        ))}

        {visibleStudents.length === 0 && (
          <div className="hairline-border rounded-2xl bg-white p-8 text-center text-sm text-muted">
            No student profiles match this filter.
          </div>
        )}
      </div>
    </div>
  );
}

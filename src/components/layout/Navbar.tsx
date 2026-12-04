"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Menu, X } from "lucide-react";
import { ButtonPrimaryPill, ButtonSecondaryPill } from "@/components/ui/ButtonPill";
import { MonogramAvatar } from "@/components/ui/MonogramAvatar";

export type NavbarVariant = "public" | "authenticated" | "minimal" | "admin";

export interface NavbarUser {
  name: string;
  initials: string;
  role: "STUDENT" | "ADMIN";
  profileSlug?: string | null;
  publicConsent?: boolean;
}

interface NavbarProps {
  variant?: NavbarVariant;
  activeRoute?: "directory" | "for-students" | "dashboard" | "admin";
  user?: NavbarUser | null;
  onSignOut?: () => void;
}

function BuildemicsMark() {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        aria-hidden="true"
        className="flex h-7 w-7 items-center justify-center rounded-lg bg-buildemics-gradient shadow-xs"
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 14 14"
          fill="none"
          aria-hidden="true"
        >
          <rect x="2" y="2" width="4" height="4" rx="1" fill="white" />
          <rect x="8" y="2" width="4" height="4" rx="1" fill="white" fillOpacity="0.8" />
          <rect x="2" y="8" width="4" height="4" rx="1" fill="white" fillOpacity="0.8" />
          <rect x="8" y="8" width="4" height="4" rx="1" fill="white" />
        </svg>
      </span>
      <span className="text-[17px] font-bold tracking-tight text-ink">
        buildemics
      </span>
    </span>
  );
}

export function Navbar({
  variant = "public",
  activeRoute = "directory",
  user = null,
  onSignOut,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const linkClass = (isActive: boolean) =>
    `text-sm font-medium transition-colors ${
      isActive
        ? "text-spark border-b-2 border-spark pb-0.5"
        : "text-muted hover:text-ink"
    }`;

  return (
    <header className="sticky top-0 z-20 border-b border-black/[0.08] bg-white/95 backdrop-blur-sm">
      <nav
        aria-label="Primary navigation"
        className="mx-auto flex h-14 max-w-[1200px] items-center justify-between px-4 sm:h-16 sm:px-6 lg:px-8"
      >
        {/* Left: Brand Mark */}
        <div className="flex items-center gap-2.5">
          <Link href="/" className="rounded-lg focus-visible:outline-spark">
            <BuildemicsMark />
          </Link>
          {variant === "admin" && (
            <span className="rounded-full bg-lavender px-2.5 py-0.5 text-xs font-semibold text-spark">
              Admin
            </span>
          )}
        </div>

        {/* Center Links (Desktop) */}
        {variant === "public" && (
          <div className="hidden items-center gap-7 md:flex">
            <Link href="/" className={linkClass(activeRoute === "directory")}>
              Directory
            </Link>
            <Link
              href={user ? (user.role === "ADMIN" ? "/admin" : "/dashboard") : "/login"}
              className={linkClass(activeRoute === "for-students")}
            >
              For Students
            </Link>
          </div>
        )}

        {variant === "authenticated" && (
          <div className="hidden items-center gap-7 md:flex">
            <Link href="/" className={linkClass(activeRoute === "directory")}>
              Directory
            </Link>
            <Link
              href="/dashboard"
              className={linkClass(activeRoute === "dashboard")}
            >
              My Dashboard
            </Link>
            {user?.role === "ADMIN" && (
              <Link href="/admin" className={linkClass(activeRoute === "admin")}>
                Admin
              </Link>
            )}
          </div>
        )}

        {variant === "admin" && (
          <div className="hidden items-center gap-7 md:flex">
            <Link href="/" className={linkClass(activeRoute === "directory")}>
              Directory
            </Link>
            <Link
              href="/dashboard"
              className={linkClass(activeRoute === "dashboard")}
            >
              Dashboard
            </Link>
            <Link href="/admin" className={linkClass(activeRoute === "admin")}>
              Admin
            </Link>
          </div>
        )}

        {/* Right Actions */}
        {variant === "minimal" ? (
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted transition-colors hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span className="sm:hidden">Directory</span>
            <span className="hidden sm:inline">Back to Directory</span>
          </Link>
        ) : (
          <div className="flex items-center gap-2.5">
            {variant === "public" && !user && (
              <>
                <ButtonSecondaryPill
                  href="/login"
                  size="sm"
                  className="hidden sm:inline-flex"
                >
                  Log in
                </ButtonSecondaryPill>
                <ButtonPrimaryPill href="/login" size="sm">
                  Create Profile
                </ButtonPrimaryPill>
              </>
            )}

            {variant === "public" && user && (
              <>
                <ButtonPrimaryPill
                  href={user.role === "ADMIN" ? "/admin" : "/dashboard"}
                  size="sm"
                >
                  {user.role === "ADMIN" ? "Admin Panel" : "My Dashboard"}
                </ButtonPrimaryPill>
                <MonogramAvatar
                  initials={user.initials}
                  name={user.name}
                  size="sm"
                  className="hidden sm:inline-flex"
                />
              </>
            )}

            {variant === "authenticated" && (
              <>
                {user?.profileSlug && user.publicConsent ? (
                  <ButtonSecondaryPill
                    href={`/students/${user.profileSlug}`}
                    size="sm"
                    className="hidden sm:inline-flex"
                  >
                    <span>View Live Page</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </ButtonSecondaryPill>
                ) : (
                  <ButtonSecondaryPill
                    href="/"
                    size="sm"
                    className="hidden sm:inline-flex"
                  >
                    <span>Directory</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </ButtonSecondaryPill>
                )}
                {user && (
                  <MonogramAvatar
                    initials={user.initials}
                    name={user.name}
                    size="sm"
                  />
                )}
                {onSignOut && (
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="hidden text-sm font-medium text-muted transition-colors hover:text-ink sm:inline-flex"
                  >
                    Sign out
                  </button>
                )}
              </>
            )}

            {variant === "admin" && (
              <>
                <ButtonSecondaryPill
                  href="/"
                  size="sm"
                  className="hidden sm:inline-flex"
                >
                  <span>View Public Directory</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </ButtonSecondaryPill>
                {user && (
                  <MonogramAvatar
                    initials={user.initials}
                    name={user.name}
                    size="sm"
                  />
                )}
                {onSignOut && (
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="hidden text-sm font-medium text-muted transition-colors hover:text-ink sm:inline-flex"
                  >
                    Sign out
                  </button>
                )}
              </>
            )}

            {/* Mobile drawer button */}
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-black/[0.08] bg-white text-ink transition-colors hover:bg-chalk md:hidden"
            >
              {mobileOpen ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Menu className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        )}
      </nav>

      {/* Mobile Slide-Down Drawer */}
      {variant !== "minimal" && mobileOpen && (
        <div className="border-t border-black/[0.08] bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3">
            <Link
              href="/"
              onClick={() => setMobileOpen(false)}
              className={`rounded-xl px-3 py-2 text-sm font-medium ${
                activeRoute === "directory"
                  ? "bg-lavender text-spark"
                  : "text-ink hover:bg-chalk"
              }`}
            >
              Directory
            </Link>

            {variant === "public" && !user && (
              <>
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl px-3 py-2 text-sm font-medium text-ink hover:bg-chalk"
                >
                  For Students
                </Link>
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl px-3 py-2 text-sm font-medium text-ink hover:bg-chalk"
                >
                  Log in
                </Link>
              </>
            )}

            {(variant === "authenticated" || (variant === "public" && user)) && (
              <Link
                href="/dashboard"
                onClick={() => setMobileOpen(false)}
                className={`rounded-xl px-3 py-2 text-sm font-medium ${
                  activeRoute === "dashboard"
                    ? "bg-lavender text-spark"
                    : "text-ink hover:bg-chalk"
                }`}
              >
                My Dashboard
              </Link>
            )}

            {(variant === "admin" || user?.role === "ADMIN") && (
              <Link
                href="/admin"
                onClick={() => setMobileOpen(false)}
                className={`rounded-xl px-3 py-2 text-sm font-medium ${
                  activeRoute === "admin"
                    ? "bg-lavender text-spark"
                    : "text-ink hover:bg-chalk"
                }`}
              >
                Admin Verification
              </Link>
            )}

            {variant === "authenticated" && user?.profileSlug && user.publicConsent && (
              <Link
                href={`/students/${user.profileSlug}`}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2 text-sm font-medium text-ink hover:bg-chalk"
              >
                View Live Page ↗
              </Link>
            )}

            {onSignOut && user && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onSignOut();
                }}
                className="rounded-xl px-3 py-2 text-left text-sm font-medium text-destructive hover:bg-destructive-bg"
              >
                Sign out
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

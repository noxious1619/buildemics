"use client";

import React, { useState } from "react";
import { Check, CheckCircle2, Copy, Share2 } from "lucide-react";
import { ButtonPrimaryPill, ButtonSecondaryPill } from "@/components/ui/ButtonPill";
import { MonogramAvatar } from "@/components/ui/MonogramAvatar";
import { OrbitalGradientBox } from "@/components/layout/OrbitalGradientBox";
import { useToast } from "@/components/ui/ToastProvider";

interface ShareProfileButtonProps {
  canonicalUrl: string;
}

export function ShareProfileButton({ canonicalUrl }: ShareProfileButtonProps) {
  const [copied, setCopied] = useState(false);
  const { showToast } = useToast();

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(canonicalUrl);
      setCopied(true);
      showToast("Profile link copied to clipboard.", "success");
      setTimeout(() => setCopied(false), 2500);
    } catch {
      showToast("Could not copy automatically — copy URL from address bar.", "warning");
    }
  }

  return (
    <ButtonPrimaryPill onClick={handleCopy} size="sm" className="w-full sm:w-auto">
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Link Copied</span>
        </>
      ) : (
        <>
          <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Share Profile</span>
        </>
      )}
    </ButtonPrimaryPill>
  );
}

interface ShareOgWidgetProps {
  fullName: string;
  initials: string;
  isBuildemicsResearcher: boolean;
  researchFocus: string;
  skills: string[];
  canonicalUrl: string;
  displayPath: string;
}

export function ShareOgWidget({
  fullName,
  initials,
  isBuildemicsResearcher,
  researchFocus,
  skills,
  canonicalUrl,
  displayPath,
}: ShareOgWidgetProps) {
  const [copied, setCopied] = useState(false);
  const { showToast } = useToast();

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(canonicalUrl);
      setCopied(true);
      showToast("Profile link copied to clipboard.", "success");
      setTimeout(() => setCopied(false), 2500);
    } catch {
      showToast("Could not copy automatically — copy URL from address bar.", "warning");
    }
  }

  return (
    <div className="hairline-border shadow-card rounded-2xl bg-white p-5">
      <p className="text-eyebrow text-muted">SOCIAL SHARE PREVIEW (OPEN GRAPH)</p>

      <OrbitalGradientBox className="mt-3 rounded-2xl p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <MonogramAvatar
              initials={initials}
              name={fullName}
              size="sm"
              variant="white"
            />
            <span className="truncate text-xs font-semibold text-white">
              {fullName}
            </span>
          </div>
          {isBuildemicsResearcher && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/25 bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-white">
              <CheckCircle2 className="h-2.5 w-2.5" aria-hidden="true" />
              <span>Buildemics Researcher</span>
            </span>
          )}
        </div>

        <p className="mt-3 line-clamp-3 text-xs leading-snug text-white/95">
          {researchFocus}
        </p>

        {skills.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {skills.slice(0, 3).map((skill) => (
              <span
                key={skill}
                className="rounded-full border border-white/20 bg-white/10 px-2 py-0.5 text-[10px] font-medium text-white"
              >
                {skill}
              </span>
            ))}
          </div>
        )}

        <p className="mt-3 truncate text-[11px] font-medium text-white/80">
          {displayPath}
        </p>
      </OrbitalGradientBox>

      <ButtonSecondaryPill
        onClick={handleCopy}
        size="sm"
        className="mt-3.5 w-full"
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5 text-spark" aria-hidden="true" />
            <span>Link Copied</span>
          </>
        ) : (
          <>
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Copy Profile Link</span>
          </>
        )}
      </ButtonSecondaryPill>
    </div>
  );
}

import React from "react";

interface OrbitalGradientBoxProps {
  children: React.ReactNode;
  className?: string;
  as?: "div" | "section" | "article";
}

export function OrbitalGradientBox({
  children,
  className = "",
  as: Tag = "div",
}: OrbitalGradientBoxProps) {
  return (
    <Tag
      className={`relative overflow-hidden rounded-3xl bg-buildemics-gradient text-white ${className}`}
    >
      {/* Subtle Buildemics orbital bezier SVG overlay anchored right */}
      <svg
        aria-hidden="true"
        viewBox="0 0 800 400"
        fill="none"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <path
          d="M 480 -40 C 560 110, 660 220, 840 310"
          stroke="rgba(255, 255, 255, 0.14)"
          strokeWidth="1.25"
        />
        <path
          d="M 380 420 C 520 260, 640 160, 830 70"
          stroke="rgba(255, 255, 255, 0.14)"
          strokeWidth="1.25"
        />
        <circle cx="622" cy="186" r="4" fill="rgba(255, 255, 255, 0.45)" />
        <circle cx="718" cy="124" r="3" fill="rgba(255, 255, 255, 0.45)" />
      </svg>

      <div className="relative z-10">{children}</div>
    </Tag>
  );
}

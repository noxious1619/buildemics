import React from "react";

interface MonogramAvatarProps {
  initials: string;
  name?: string;
  size?: "sm" | "md" | "lg" | "xl";
  variant?: "lavender" | "solid" | "white";
  className?: string;
}

const SIZE_STYLES = {
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-14 w-14 text-lg",
  xl: "h-[72px] w-[72px] text-2xl",
};

const VARIANT_STYLES = {
  lavender: "bg-lavender text-deep border border-spark/10",
  solid: "bg-spark text-white",
  white: "bg-white text-deep shadow-xs",
};

export function MonogramAvatar({
  initials,
  name,
  size = "md",
  variant = "lavender",
  className = "",
}: MonogramAvatarProps) {
  const cleanInitials = (initials || "ST").slice(0, 2).toUpperCase();

  return (
    <span
      role="img"
      aria-label={name ? `${name} monogram` : `${cleanInitials} monogram`}
      className={`inline-flex shrink-0 select-none items-center justify-center rounded-full font-bold tracking-tight ${SIZE_STYLES[size]} ${VARIANT_STYLES[variant]} ${className}`}
    >
      {cleanInitials}
    </span>
  );
}

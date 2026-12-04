import React from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";

interface BasePillProps {
  children: React.ReactNode;
  className?: string;
  href?: string;
  size?: "sm" | "md";
}

type ButtonPillProps = BasePillProps &
  Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children"> & {
    loading?: boolean;
  };

const SIZE_CLASSES = {
  sm: "min-h-[36px] px-4 py-1.5 text-xs",
  md: "min-h-[40px] px-5 py-2 text-sm",
};

export function ButtonPrimaryPill({
  children,
  className = "",
  href,
  size = "md",
  loading = false,
  disabled = false,
  type = "button",
  ...rest
}: ButtonPillProps) {
  const classes = `inline-flex items-center justify-center gap-2 rounded-full bg-pill-cta font-semibold text-white shadow-sm transition-all duration-150 hover:opacity-95 hover:shadow-md active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 ${SIZE_CLASSES[size]} ${className}`;

  if (href && !disabled && !loading) {
    return (
      <Link href={href} className={classes}>
        {children}
      </Link>
    );
  }

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={classes}
      {...rest}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}

export function ButtonSecondaryPill({
  children,
  className = "",
  href,
  size = "md",
  loading = false,
  disabled = false,
  type = "button",
  ...rest
}: ButtonPillProps) {
  const classes = `inline-flex items-center justify-center gap-2 rounded-full border border-spark bg-white font-semibold text-ink transition-colors duration-150 hover:bg-lavender active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 ${SIZE_CLASSES[size]} ${className}`;

  if (href && !disabled && !loading) {
    return (
      <Link href={href} className={classes}>
        {children}
      </Link>
    );
  }

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={classes}
      {...rest}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}

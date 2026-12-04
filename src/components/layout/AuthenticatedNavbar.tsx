"use client";

import React from "react";
import { useRouter } from "next/navigation";
import {
  Navbar,
  type NavbarUser,
  type NavbarVariant,
} from "@/components/layout/Navbar";
import { useToast } from "@/components/ui/ToastProvider";

interface AuthenticatedNavbarProps {
  variant: Exclude<NavbarVariant, "minimal">;
  activeRoute: "directory" | "for-students" | "dashboard" | "admin";
  user: NavbarUser;
}

export function AuthenticatedNavbar({
  variant,
  activeRoute,
  user,
}: AuthenticatedNavbarProps) {
  const router = useRouter();
  const { showToast } = useToast();

  async function handleSignOut() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      showToast("Signed out cleanly.", "success");
      router.push("/login");
      router.refresh();
    } catch {
      showToast("Unable to sign out right now.", "error");
    }
  }

  return (
    <Navbar
      variant={variant}
      activeRoute={activeRoute}
      user={user}
      onSignOut={handleSignOut}
    />
  );
}

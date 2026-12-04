"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Navbar, type NavbarUser } from "@/components/layout/Navbar";
import { useToast } from "@/components/ui/ToastProvider";

interface PublicNavbarProps {
  user?: NavbarUser | null;
  activeRoute?: "directory" | "for-students";
}

export function PublicNavbar({
  user = null,
  activeRoute = "directory",
}: PublicNavbarProps) {
  const router = useRouter();
  const { showToast } = useToast();

  async function handleSignOut() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      showToast("Signed out cleanly.", "success");
      router.refresh();
    } catch {
      showToast("Unable to sign out right now.", "error");
    }
  }

  return (
    <Navbar
      variant="public"
      activeRoute={activeRoute}
      user={user}
      onSignOut={user ? handleSignOut : undefined}
    />
  );
}

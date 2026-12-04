"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, Lock } from "lucide-react";
import { ButtonPrimaryPill, ButtonSecondaryPill } from "@/components/ui/ButtonPill";
import { useToast } from "@/components/ui/ToastProvider";

type AuthMode = "login" | "register";

export function LoginForm() {
  const router = useRouter();
  const { showToast } = useToast();

  const [mode, setMode] = useState<AuthMode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState<"student" | "admin" | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  function switchMode(nextMode: AuthMode) {
    setMode(nextMode);
    setErrorMessage(null);
    setInfoMessage(null);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);
    setIsSubmitting(true);

    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login"
          ? { email, password }
          : { name, email, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setErrorMessage(
          data?.error?.message ?? "Please check your details and try again."
        );
        return;
      }

      if (mode === "register") {
        showToast("Account created — your profile starts private by default.", "success");
        router.push("/dashboard");
      } else {
        const destination = data?.user?.role === "ADMIN" ? "/admin" : "/dashboard";
        showToast(`Welcome back, ${data?.user?.name ?? "researcher"}.`, "success");
        router.push(destination);
      }
      router.refresh();
    } catch {
      setErrorMessage("Network error while signing in. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDemoLogin(persona: "student" | "admin") {
    setErrorMessage(null);
    setInfoMessage(null);
    setDemoLoading(persona);

    try {
      const res = await fetch("/api/auth/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ persona }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMessage(
          data?.error?.message ?? "Demo access is unavailable right now."
        );
        return;
      }

      showToast(
        persona === "admin"
          ? "Signed in as Buildemics Admin."
          : "Signed in as Demo Student.",
        "success"
      );
      router.push(data.redirectTo ?? (persona === "admin" ? "/admin" : "/dashboard"));
      router.refresh();
    } catch {
      setErrorMessage("Unable to start demo session right now.");
    } finally {
      setDemoLoading(null);
    }
  }

  function handleGoogleClick() {
    setErrorMessage(null);
    const msg =
      "Google OAuth is planned post-MVP. Use email & password or Continue as Demo Student below.";
    setInfoMessage(msg);
    showToast("Use email login or Demo Student access below.", "warning");
  }

  const busy = isSubmitting || demoLoading !== null;

  return (
    <div className="flex w-full flex-col items-center">
      <div className="hairline-border shadow-card w-full max-w-[440px] rounded-3xl bg-white p-6 sm:p-8">
        {/* Segmented Pill Tabs */}
        <div
          role="tablist"
          aria-label="Authentication mode"
          className="grid grid-cols-2 rounded-full bg-lavender p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === "login"}
            onClick={() => switchMode("login")}
            className={`rounded-full py-2 text-sm font-semibold transition-all duration-150 ${
              mode === "login"
                ? "bg-white text-spark shadow-xs"
                : "text-muted hover:text-ink"
            }`}
          >
            Log in
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "register"}
            onClick={() => switchMode("register")}
            className={`rounded-full py-2 text-sm font-semibold transition-all duration-150 ${
              mode === "register"
                ? "bg-white text-spark shadow-xs"
                : "text-muted hover:text-ink"
            }`}
          >
            Create account
          </button>
        </div>

        {/* Heading & Copy */}
        <div className="mt-6">
          <h1 className="text-page-h1 text-ink">
            {mode === "login" ? (
              <>
                Welcome back
                <br />
                to <span className="text-spark">Buildemics.</span>
              </>
            ) : (
              <>
                Join the <span className="text-spark">Buildemics</span>
                <br />
                research directory.
              </>
            )}
          </h1>
          <p className="mt-2 text-sm text-muted">
            {mode === "login"
              ? "Sign in to build, edit, or publish your student research profile."
              : "Your profile starts completely private until you enable public consent."}
          </p>
        </div>

        {/* Scaffolded Google OAuth Button */}
        <button
          type="button"
          onClick={handleGoogleClick}
          disabled={busy}
          className="mt-5 flex w-full items-center justify-center gap-2.5 rounded-full border border-black/[0.10] bg-white px-4 py-2.5 text-sm font-semibold text-ink transition-colors duration-150 hover:bg-chalk disabled:cursor-not-allowed disabled:opacity-60"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.3 0 6.08-1.09 8.11-2.96l-3.88-3.05c-1.08.72-2.46 1.15-4.23 1.15-3.25 0-6-2.19-6.98-5.14H1.01v3.14C3.03 21.15 7.21 24 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.02 14c-.25-.72-.39-1.49-.39-2.29s.14-1.57.39-2.29V6.28H1.01A11.98 11.98 0 0 0 0 11.71c0 1.93.46 3.76 1.01 5.43L5.02 14Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.58c1.8 0 3.41.62 4.68 1.84l3.51-3.51C18.07 1.09 15.3 0 12 0 7.21 0 3.03 2.85 1.01 6.28l4.01 3.14C6 6.77 8.75 4.58 12 4.58Z"
            />
          </svg>
          <span>Continue with Google</span>
        </button>

        {/* Divider */}
        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-black/[0.08]" />
          <span className="text-xs font-medium text-muted">
            or continue with email
          </span>
          <div className="h-px flex-1 bg-black/[0.08]" />
        </div>

        {/* Inline Alerts */}
        {errorMessage && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-red-200 bg-destructive-bg px-3.5 py-2.5 text-xs font-medium text-destructive"
          >
            {errorMessage}
          </div>
        )}

        {infoMessage && (
          <div
            role="status"
            className="mb-4 rounded-xl border border-amber-200 bg-warning-bg px-3.5 py-2.5 text-xs font-medium text-warning"
          >
            {infoMessage}
          </div>
        )}

        {/* Email / Password Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "register" && (
            <div>
              <label
                htmlFor="auth-name"
                className="mb-1.5 block text-xs font-semibold text-ink"
              >
                Full Name
              </label>
              <input
                id="auth-name"
                name="name"
                type="text"
                autoComplete="name"
                required
                minLength={2}
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ananya Rao"
                className="w-full rounded-xl border border-black/[0.12] bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/60 focus:border-spark focus:outline-none"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="auth-email"
              className="mb-1.5 block text-xs font-semibold text-ink"
            >
              Email address
            </label>
            <input
              id="auth-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ananya.rao@example.com"
              className="w-full rounded-xl border border-black/[0.12] bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/60 focus:border-spark focus:outline-none"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="auth-password"
                className="block text-xs font-semibold text-ink"
              >
                Password
              </label>
              {mode === "login" && (
                <button
                  type="button"
                  onClick={() =>
                    setInfoMessage(
                      "Evaluators can use 'Continue as Demo Student' below, or sign in with demo.student@buildemics.dev / Buildemics2026!."
                    )
                  }
                  className="text-xs font-medium text-spark hover:underline"
                >
                  Forgot password?
                </button>
              )}
            </div>
            <div className="relative">
              <input
                id="auth-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                required
                minLength={mode === "register" ? 8 : 1}
                maxLength={72}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  mode === "register" ? "At least 8 characters" : "••••••••"
                }
                className="w-full rounded-xl border border-black/[0.12] bg-white py-2.5 pr-10 pl-3.5 text-sm text-ink placeholder:text-muted/60 focus:border-spark focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute inset-y-0 right-2.5 flex items-center rounded-lg px-1 text-muted hover:text-ink"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <ButtonPrimaryPill
            type="submit"
            loading={isSubmitting}
            disabled={busy}
            className="w-full"
          >
            <span>{mode === "login" ? "Log in" : "Create account"}</span>
            {!isSubmitting && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
          </ButtonPrimaryPill>
        </form>

        {/* Evaluator Demo Access Panel */}
        <div className="mt-6 rounded-2xl border border-spark/10 bg-lavender p-4 sm:p-5">
          <p className="text-eyebrow text-deep">EVALUATOR · DEMO ACCESS</p>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            Explore the full consent, AI upload, and publishing flow instantly.
          </p>
          <ButtonSecondaryPill
            type="button"
            onClick={() => handleDemoLogin("student")}
            loading={demoLoading === "student"}
            disabled={busy}
            className="mt-3.5 w-full"
          >
            Continue as Demo Student
          </ButtonSecondaryPill>
          <div className="mt-3 text-center">
            <button
              type="button"
              onClick={() => handleDemoLogin("admin")}
              disabled={busy}
              className="inline-flex items-center gap-1 text-xs font-semibold text-spark transition-colors hover:text-deep disabled:opacity-60"
            >
              <span>
                {demoLoading === "admin"
                  ? "Opening Admin Badge Panel..."
                  : "Open Admin Badge Panel"}
              </span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Privacy Reassurance Footer */}
      <p className="mt-5 flex max-w-[360px] items-start justify-center gap-2 text-center text-xs text-muted">
        <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
        <span>
          Your profile stays completely private until you explicitly turn on public
          consent.
        </span>
      </p>
    </div>
  );
}

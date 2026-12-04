import { Lock, ArrowRight } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { ButtonPrimaryPill } from "@/components/ui/ButtonPill";

export default function NotFoundPage() {
  return (
    <div
      className="flex min-h-screen flex-col bg-chalk"
      style={{
        backgroundImage:
          "radial-gradient(circle at 50% 42%, rgba(186, 140, 238, 0.16), transparent 62%)",
      }}
    >
      <Navbar variant="minimal" />

      <main className="mx-auto flex w-full max-w-[1200px] flex-1 items-center justify-center px-4 py-12 sm:px-6">
        <div className="hairline-border shadow-card w-full max-w-[440px] rounded-3xl bg-white p-7 text-center sm:p-9">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-lavender text-spark">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </div>

          <h1 className="text-page-h1 mt-5 text-ink">
            This profile is private or unavailable.
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-muted">
            The student may have set their directory visibility to private, or
            the profile URL does not exist.
          </p>

          <ButtonPrimaryPill href="/" className="mt-6 w-full">
            <span>Browse Public Directory</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </ButtonPrimaryPill>
        </div>
      </main>
    </div>
  );
}

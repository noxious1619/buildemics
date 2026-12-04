import type { Metadata } from "next";
import { Navbar } from "@/components/layout/Navbar";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = {
  title: "Sign In",
  description:
    "Sign in or create a Buildemics student account to manage public consent and build your research profile.",
};

export default function LoginPage() {
  return (
    <div
      className="flex min-h-screen flex-col bg-chalk"
      style={{
        backgroundImage:
          "radial-gradient(circle at 50% 42%, rgba(186, 140, 238, 0.16), transparent 62%)",
      }}
    >
      <Navbar variant="minimal" />
      <main className="mx-auto flex w-full max-w-[1200px] flex-1 items-center justify-center px-4 py-8 sm:px-6 sm:py-12">
        <LoginForm />
      </main>
    </div>
  );
}

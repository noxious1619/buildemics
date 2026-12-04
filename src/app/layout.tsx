import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { ToastProvider } from "@/components/ui/ToastProvider";
import { getSiteUrl } from "@/lib/site";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: "Buildemics — Student Public Research Directory",
    template: "%s · Buildemics Student Directory",
  },
  description:
    "Explore independent high-school and middle-school research investigations, technical prototypes, and 10-week PhD-mentored Buildemics cohorts.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-screen flex flex-col bg-chalk text-ink antialiased selection:bg-lavender selection:text-spark">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}

import React from "react";
import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-black/[0.08] bg-white">
      <div className="mx-auto flex max-w-[1200px] flex-col items-center justify-between gap-2 px-4 py-6 text-center sm:flex-row sm:px-6 sm:text-left lg:px-8">
        <p className="text-xs text-muted">
          <span className="font-semibold text-ink">buildemics</span> · student research directory
        </p>
        <p className="text-xs text-muted">
          Indexed for search &amp; AI discovery (
          <Link href="/sitemap.xml" className="underline decoration-black/20 hover:text-spark">
            sitemap.xml
          </Link>{" "}
          ·{" "}
          <Link href="/llms.txt" className="underline decoration-black/20 hover:text-spark">
            llms.txt
          </Link>
          )
        </p>
      </div>
    </footer>
  );
}

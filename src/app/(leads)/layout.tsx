import type { Metadata } from "next";
import { fraunces, plexSans, plexMono } from "@/lib/fonts";
import "../globals.css";

const MAIN_SITE_URL = "https://www.restaurant-cambodia.com";

// Private — never indexed, and never linked to from the main site. Visited
// only via a per-supplier access link (?token=...), see src/proxy.ts and
// src/app/(leads)/leads/page.tsx.
export const metadata: Metadata = {
  title: "Restaurant Leads | Restaurant Cambodia Supply",
  robots: { index: false, follow: false },
};

export default function LeadsLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`h-full antialiased ${fraunces.variable} ${plexSans.variable} ${plexMono.variable}`}>
      <body className="min-h-full flex flex-col bg-paper text-ink font-sans">
        <header className="border-b-2 border-ink bg-paper sticky top-0 z-10">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4">
            <a href={MAIN_SITE_URL} className="font-mono text-[11px] tracking-wide text-ink-soft sm:text-[13px]">
              <span className="hidden sm:inline">RESTAURANT CAMBODIA SUPPLY </span>
              <span className="sm:hidden">RC SUPPLY </span>
              <b className="text-ink font-semibold">LEADS</b>
            </a>
            <a href={MAIN_SITE_URL} className="font-mono text-xs text-ink-soft hover:text-stamp">
              ← Back to main directory
            </a>
          </div>
        </header>
        <main className="flex-1">{children}</main>
        <footer className="border-t-2 border-ink bg-paper">
          <div className="mx-auto max-w-6xl px-4 py-6 font-mono text-xs text-ink-soft">
            <p>
              Restaurant Cambodia Supply Leads &mdash; a private directory for Featured suppliers. Keep your
              access link to yourself.
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}

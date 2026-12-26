import type { Metadata } from "next";
import Link from "next/link";
import { Cloud } from "lucide-react";
import "./globals.css";

export const metadata: Metadata = {
  title: "CloudWise — Cloud Service Model & Cost Advisor",
  description: "ABES Cloud Hackathon 2026 · Problem 2",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
            <Link href="/" className="flex items-center gap-2 font-semibold text-slate-900">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
                <Cloud className="h-4 w-4" />
              </span>
              <span>CloudWise</span>
              <span className="hidden rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700 sm:inline">
                ABES Cloud
              </span>
            </Link>
            <nav className="flex items-center gap-4 text-sm font-medium text-slate-600">
              <Link href="/" className="hover:text-blue-600">
                Calculator
              </Link>
              <Link href="/compare" className="hover:text-blue-600">
                Compare
              </Link>
              <Link href="/how-we-decide" className="hover:text-blue-600">
                How We Decide
              </Link>
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
      </body>
    </html>
  );
}

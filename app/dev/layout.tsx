import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isDevToolsEnabled } from "@/lib/dev/guard";

export const metadata: Metadata = {
  title: "Owner tools",
  robots: { index: false, follow: false },
};

export default function DevLayout({ children }: LayoutProps<"/dev">) {
  if (!isDevToolsEnabled()) notFound();
  return (
    <div className="mx-auto max-w-6xl px-4 pb-20 pt-6 sm:px-6">
      <div className="mb-8 flex flex-wrap items-center gap-3 rounded-2xl border border-amber/40 bg-amber/10 px-4 py-3 text-sm">
        <span className="slate text-amber">Dev only</span>
        <span className="text-bone-dim">These pages exist only with npm run dev and return 404 in production.</span>
        <nav className="ml-auto flex gap-3">
          <Link href="/dev/add" className="underline">
            Add a quote
          </Link>
          <Link href="/dev/review" className="underline">
            Review candidates
          </Link>
        </nav>
      </div>
      {children}
    </div>
  );
}

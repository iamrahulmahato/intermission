import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { MotionProvider } from "@/components/motion-provider";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { fullTagline, getSiteUrl, site } from "@/lib/site";
import "./globals.css";

// Self-hosted (scripts/fetch-fonts.ts), so builds never depend on Google Fonts.
// Japanese glyphs live in separate tiny families that the browser falls back to per character.
const display = localFont({
  src: "../assets/fonts/web/dela-gothic-one-latin-400-normal.woff2",
  weight: "400",
  variable: "--font-dela",
  display: "swap",
});

const displayJa = localFont({
  src: "../assets/fonts/web/dela-gothic-one-ja-subset.woff2",
  weight: "400",
  variable: "--font-dela-ja",
  display: "swap",
  preload: false,
});

const sans = localFont({
  src: [
    { path: "../assets/fonts/web/zen-kaku-gothic-new-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../assets/fonts/web/zen-kaku-gothic-new-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "../assets/fonts/web/zen-kaku-gothic-new-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-zen",
  display: "swap",
  // Only the display face (the LCP headline) is preloaded; body text swaps in.
  preload: false,
});

const dot = localFont({
  src: "../assets/fonts/web/dotgothic16-latin-400-normal.woff2",
  weight: "400",
  variable: "--font-dot16",
  display: "swap",
  preload: false,
});

const dotJa = localFont({
  src: "../assets/fonts/web/dotgothic16-ja-subset.woff2",
  weight: "400",
  variable: "--font-dot16-ja",
  display: "swap",
  preload: false,
});

const fontVariables = [display, displayJa, sans, dot, dotJa].map((font) => font.variable).join(" ");

const googleVerification = process.env.GOOGLE_SITE_VERIFICATION?.trim();

export const metadata: Metadata = {
  metadataBase: getSiteUrl(),
  title: { default: `${site.name}: comforting quotes from movies, series and anime`, template: `%s · ${site.name}` },
  description: `${fullTagline} ${site.description}`,
  applicationName: site.name,
  authors: [{ name: site.maker.name, url: site.maker.instagramUrl }],
  openGraph: { siteName: site.name, type: "website", locale: "en_US" },
  twitter: { card: "summary_large_image" },
  verification: googleVerification ? { google: googleVerification } : undefined,
};

export const viewport: Viewport = {
  themeColor: "#0d0c0b",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={fontVariables}>
      <body className="flex min-h-svh flex-col bg-ink text-bone">
        <a
          href="#main"
          className="sr-only z-50 rounded-full bg-amber px-4 py-2 font-bold text-ink focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        >
          Skip to content
        </a>
        <MotionProvider>
          <SiteHeader />
          <main id="main" className="relative flex-1">
            {children}
          </main>
          <SiteFooter />
        </MotionProvider>
        <div className="grain" aria-hidden="true" />
      </body>
    </html>
  );
}

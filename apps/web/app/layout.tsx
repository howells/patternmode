import type { Metadata, Viewport } from "next";
import { ThemeProvider } from "next-themes";
import type { ReactNode } from "react";

import "./globals.css";
import "./shell.css";

import { PageTransition } from "@/components/page-transition";
import { SiteHeader } from "@/components/site-header";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  description: "React interface components by Daniel Howells.",
  icons: [{ rel: "icon", url: "/favicon.svg" }],
  metadataBase: new URL(SITE_URL),
  openGraph: { siteName: "Patternmode", type: "website" },
  title: "Patternmode",
};

export const viewport: Viewport = {
  // The browser bar takes the page's ground; it follows the system, since a
  // reader's own choice lives on the client.
  themeColor: [
    { color: "#fbfbf9", media: "(prefers-color-scheme: light)" },
    { color: "#111418", media: "(prefers-color-scheme: dark)" },
  ],
  viewportFit: "cover",
};

/**
 * The window never scrolls. One compact header sits above a clipped region,
 * and each page brings its own scrolling pane: Home's single column, or a
 * component's reference beside its fixed demo.
 */
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // next-themes sets the mode class on <html> before React hydrates.
    <html lang="en-GB" suppressHydrationWarning>
      <body className="site">
        <ThemeProvider attribute="class" disableTransitionOnChange>
          <a className="skip-link" href="#content">
            Skip to content
          </a>
          <SiteHeader />
          <PageTransition>{children}</PageTransition>
        </ThemeProvider>
      </body>
    </html>
  );
}

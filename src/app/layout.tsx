import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import "./globals.css";
import { GoogleAnalytics } from "@/components/analytics/google-analytics";
import { InstallPrompt } from "@/components/install/install-prompt";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { JsonLd } from "@/components/seo/json-ld";
import { ThemeProvider } from "@/components/theme/theme-provider";
import { PUBLISHER } from "@/lib/schema";
import { getSiteUrl, SITE_NAME, SITE_TAGLINE } from "@/lib/site";

const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
});

const SITE_DESCRIPTION =
  "Video game news, upcoming games, leaks, releases and reviews for every platform, in 60 words or fewer, each linked to the original report.";

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: `${SITE_NAME}: ${SITE_TAGLINE}`,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  alternates: {
    types: { "application/rss+xml": [{ url: "/feed.xml", title: `${SITE_NAME} RSS Feed` }] },
  },
  robots: { index: false, follow: false, "max-image-preview": "large", "max-snippet": -1 },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: `${SITE_NAME}: ${SITE_TAGLINE}`,
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME}: ${SITE_TAGLINE}`,
    description: SITE_DESCRIPTION,
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#dfe1e6" },
    { media: "(prefers-color-scheme: dark)", color: "#12152b" },
  ],
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      name: SITE_NAME,
      url: getSiteUrl(),
      description: SITE_DESCRIPTION,
      inLanguage: "en",
    },
    { ...PUBLISHER, description: SITE_DESCRIPTION },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${archivo.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <GoogleAnalytics />
        <JsonLd data={jsonLd} />
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
        >
          <p className="bg-foreground px-4 py-2 text-center text-xs text-background">
            Private preview. Members and comments are samples, and what you change stays in this tab.
          </p>
          <SiteHeader />
          <main className="flex flex-1 flex-col">{children}</main>
          <SiteFooter />
          <InstallPrompt />
        </ThemeProvider>
      </body>
    </html>
  );
}

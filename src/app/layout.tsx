import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AppShell } from "@/components/AppShell";

export const metadata: Metadata = {
  title: { default: "Avianaa — Learn, Play and Grow", template: "%s · Avianaa" },
  description: "Free, ad-free learning for kids: Quizzy Quest levels for Grades 1–12, Superpower Academy life skills, mini games and Aviana Creation books. Progress stays on your device.",
  applicationName: "Avianaa",
  metadataBase: new URL("https://www.avianaa.com"),
  icons: { icon: [{ url: "/favicon.svg", type: "image/svg+xml" }, { url: "/brand/icon-192.png", sizes: "192x192", type: "image/png" }], apple: "/apple-touch-icon.png" },
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Avianaa", statusBarStyle: "default" },
  openGraph: { title: "Avianaa — Learn, Play and Grow", description: "Quizzy Quest, Superpower Academy, mini games and books for kids. Free, with no ads.", siteName: "Avianaa", type: "website", images: [{ url: "/brand/og-image.png", width: 1200, height: 630, alt: "Avianaa" }] },
  twitter: { card: "summary_large_image", images: ["/brand/og-image.png"] },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#FFF8EE",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}

import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Geist } from "next/font/google";
import { SITE } from "@/lib/site";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  axes: ["opsz"],
  variable: "--font-bricolage",
  display: "swap",
});

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist",
  display: "swap",
});

const description =
  "Fully furnished rooms for male students in Ochacho Estate, Idu, with steady electricity, constant water, Wi‑Fi and 24/7 security. Pick your bed and pay online.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: "Mau Lodge — Student hostel in Idu", template: "%s — Mau Lodge" },
  description,
  openGraph: {
    type: "website",
    siteName: "Mau Lodge",
    title: "Mau Lodge — Student hostel in Idu",
    description,
    locale: "en_NG",
    images: [{ url: "/images/building.jpg", alt: "The Mau Lodge building" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#060C2E",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${bricolage.variable} ${geist.variable}`}>
      <body>
        {/* Without JavaScript the hero intro never runs, so show its content straight away. */}
        <noscript>
          <style>{`.intro{opacity:1!important}.intro-word{transform:none!important}`}</style>
        </noscript>
        {children}
      </body>
    </html>
  );
}

import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import "./globals.css";

export const viewport: Viewport = {
  themeColor: "#0d5c49",
};

const title = "BC Salmon Map | DFO Region 2 Fishing Guide";
const description =
  "A bilingual, mobile-friendly map of the salmon opportunities, limits and boundaries listed by Fisheries and Oceans Canada for Region 2.";

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host") ?? "bc-salmon-map-region2.derekzhan.chatgpt.site";
  const protocol = requestHeaders.get("x-forwarded-proto") ?? (host.includes("localhost") ? "http" : "https");
  const origin = `${protocol}://${host}`;

  return {
    title,
    description,
    icons: {
      icon: "/favicon.svg",
      shortcut: "/favicon.svg",
      apple: "/apple-touch-icon.png",
    },
    appleWebApp: {
      capable: true,
      title: "三文鱼地图",
      statusBarStyle: "default",
    },
    openGraph: {
      title,
      description,
      type: "website",
      images: [{ url: `${origin}/og-v4.png`, width: 1732, height: 908, alt: "BC Salmon Map — highlighted fishing reach" }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [`${origin}/og-v4.png`],
    },
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // Translation extensions stamp their own attributes on <html> before React
    // hydrates; suppressing here covers only this element's own attributes.
    <html lang="zh-CN" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}

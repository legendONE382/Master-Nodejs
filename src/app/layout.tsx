import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { SiteFooter } from "@/components/SiteFooter";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Come & Master Node.js",
    template: "%s · Come & Master Node.js",
  },
  description:
    "Learn JavaScript and Node.js through practical lessons, real coding challenges and an interactive 2D adventure. Go from beginner to building and deploying complete full-stack applications.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Master Node.js", statusBarStyle: "default" },
  icons: { icon: "/icon.svg", apple: "/icon-512.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f6f4ee",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        {children}
        <SiteFooter />
        <script
          dangerouslySetInnerHTML={{
            __html: `if ('serviceWorker' in navigator) { window.addEventListener('load', function () { navigator.serviceWorker.register('/sw.js').catch(function () {}); }); }`,
          }}
        />
      </body>
    </html>
  );
}

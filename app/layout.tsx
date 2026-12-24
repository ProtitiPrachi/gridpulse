import "@fontsource-variable/ibm-plex-sans";
import "@fontsource-variable/noto-sans-bengali";
import type { Metadata } from "next";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { Suspense, type ReactNode } from "react";
import { Header } from "@/components/ui/header";
import { DataProvider } from "@/lib/data-context";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "GridPulse", template: "%s | GridPulse" },
  description: "Morning briefing for a network of 40 EV charging stations in Dhaka.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <link rel="preconnect" href="https://tiles.openfreemap.org" crossOrigin="anonymous" />
        <NuqsAdapter>
          <DataProvider>
            <a href="#main" className="skip-link">Skip to content</a>
            <Suspense>
              <Header />
              <main id="main" tabIndex={-1}>{children}</main>
            </Suspense>
          </DataProvider>
        </NuqsAdapter>
      </body>
    </html>
  );
}

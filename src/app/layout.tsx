import type { Metadata, Viewport } from "next";
import { SpeedInsights } from "@vercel/speed-insights/next";

import {ConnectionStatus} from "@/components/app/connection-status";
import "./globals.css";

export const viewport: Viewport = { viewportFit: "cover" };

export const metadata: Metadata = {
  title: "Weldoo",
  description: "A vertical professional network for welders.",
};

export default function RootLayout({
  children,
  overlay,
}: Readonly<{
  children: React.ReactNode;
  overlay: React.ReactNode;
}>) {
  return (
    <html lang="en" data-deployment={process.env.NEXT_PUBLIC_VERCEL_ENV ?? "development"}>
      <body>
        {children}
        {overlay}
        <ConnectionStatus />
        {process.env.VERCEL ? <SpeedInsights /> : null}
      </body>
    </html>
  );
}

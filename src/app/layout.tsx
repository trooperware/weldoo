import {ViewerZone} from '@/components/app/viewer-zone';
import {requestZone} from '@/lib/time/request-zone';
import type { Metadata, Viewport } from "next";
import { SpeedInsights } from "@vercel/speed-insights/next";

import {ConnectionStatus} from "@/components/app/connection-status";
import "./globals.css";
import {currentFreemium} from "@/lib/plans/freemium";
import {FreemiumProvider} from "@/components/plans/freemium";

export const viewport: Viewport = { viewportFit: "cover" };

export const metadata: Metadata = {
  title: "Weldoo",
  description: "A vertical professional network for welders.",
};

export default async function RootLayout({
  children,
  overlay,
}: Readonly<{
  children: React.ReactNode;
  overlay: React.ReactNode;
}>) {
  return (
    <html lang="en" data-deployment={process.env.NEXT_PUBLIC_VERCEL_ENV ?? "development"}>
      <body>
        <ViewerZone zone={await requestZone()}><FreemiumProvider active={await currentFreemium()}>{children}{overlay}</FreemiumProvider></ViewerZone>
        <ConnectionStatus />
        {process.env.VERCEL ? <SpeedInsights /> : null}
      </body>
    </html>
  );
}

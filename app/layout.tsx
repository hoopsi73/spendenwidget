import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Spendenaktion 2027",
  description:
    "Gemeinsam laut. Gemeinsam helfen. Spenden für Menschen und ihre Familien in Österreich.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="de-AT">
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}

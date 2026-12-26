import type { Metadata } from "next";
import "./globals.css";
import Shell from "@/components/Shell";

export const viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" as const };
export const metadata: Metadata = {
  title: "AVADA | One Platform. Total Business Intelligence.",
  description: "AVADA. One Platform. Total Business Intelligence for Fly Aviation Travel.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}

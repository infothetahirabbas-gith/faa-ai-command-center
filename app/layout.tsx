import type { Metadata } from "next";
import "./globals.css";
import Shell from "@/components/Shell";

export const viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" as const };
export const metadata: Metadata = {
  title: "FAA AI Command Center | Fly Aviation Travel AI OS",
  description: "FAA AI Command Center: the AI Business Operating System for Fly Aviation Travel. Executive dashboard, AI Personal Assistant and governed department modules.",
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

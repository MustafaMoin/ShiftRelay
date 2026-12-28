import type { Metadata } from "next";
import { LocaleProvider } from "@/components/providers/LocaleContext";
import { OfflineBanner } from "@/components/ui/OfflineBanner";
import "./globals.css";

export const metadata: Metadata = {
  title: "ShiftRelay AI — Policy-Grounded Hospitality Training & Decision Replay",
  description:
    "Rehearse high-stakes hotel front-desk conversations, rewind critical decisions under versioned policies, and coach teams with live supervisor handoffs.",
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark">
      <body>
        <a href="#main-content" className="sr-skip">
          Skip to content
        </a>
        <LocaleProvider>
          {children}
          <OfflineBanner />
        </LocaleProvider>
      </body>
    </html>
  );
}

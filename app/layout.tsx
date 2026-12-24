import "./globals.css";
import type { Metadata } from "next";
import { LanguageProvider } from "../components/LanguageProvider";
import AppFeedback from "../components/AppFeedback";
import { BrandingProvider } from "../components/Branding";
import GlobalChat from "../components/GlobalChat";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Dashboard interface recreation",
  icons: {
    icon: "/assets/falcon.svg",
    shortcut: "/assets/falcon.svg",
    apple: "/assets/falcon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <BrandingProvider>
          <LanguageProvider>
            <AppFeedback>
              {children}
              <GlobalChat />
            </AppFeedback>
          </LanguageProvider>
        </BrandingProvider>
      </body>
    </html>
  );
}

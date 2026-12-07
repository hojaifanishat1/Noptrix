import type { Metadata } from "next";

import "./globals.css";

import { AppProvider } from "@/providers/AppProvider";
import { ThemeProvider } from "@/providers/ThemeProvider";
import PlatformFavicon from "@/components/branding/PlatformFavicon";
import CustomerNavigationGate from "@/components/navigation/CustomerNavigationGate";

export const metadata: Metadata = {
  title: "NOPTRIX",
  description: "Professional Ecommerce Platform",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "NOPTRIX",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      {
        url: "/favicon.ico?v=4",
        type: "image/x-icon",
      },
      {
        url: "/noptrix-mark.svg",
        type: "image/svg+xml",
      },
    ],
    apple: "/noptrix-mark.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <ThemeProvider>
          <AppProvider>
            <PlatformFavicon />
            <CustomerNavigationGate>{children}</CustomerNavigationGate>
          </AppProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

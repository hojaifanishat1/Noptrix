import type { ReactNode } from "react";
import BottomNavigation from "@/components/navigation/BottomNavigation";

export default function SiteLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <>
      {children}
      <BottomNavigation />
    </>
  );
}

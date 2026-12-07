"use client";

import { usePathname } from "next/navigation";
import BottomNavigation from "@/components/navigation/BottomNavigation";

export default function CustomerNavigationGate({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const pathname = usePathname();

  const isAdminArea =
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname === "/owner" ||
    pathname.startsWith("/owner/");

  if (isAdminArea) {
    return <>{children}</>;
  }

  return (
    <>
      <div className="min-h-screen pb-28">{children}</div>
      <BottomNavigation />
    </>
  );
}

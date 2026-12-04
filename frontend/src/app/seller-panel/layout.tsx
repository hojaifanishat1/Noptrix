import type { ReactNode } from "react";

import SellerPanelShell from "@/components/seller/SellerPanelShell";
import { SellerAuthProvider } from "@/providers/SellerAuthProvider";

export default function SellerPanelLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <SellerAuthProvider>
      <SellerPanelShell>{children}</SellerPanelShell>
    </SellerAuthProvider>
  );
}

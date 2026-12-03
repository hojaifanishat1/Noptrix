import { Suspense } from "react";
import SellerLoginForm from "@/features/auth/seller/seller-login-form";

export default function SellerLoginPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 text-sm text-slate-400">
          Loading seller sign in...
        </main>
      }
    >
      <SellerLoginForm />
    </Suspense>
  );
}

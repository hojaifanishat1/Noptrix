import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import LiveChatWorkspace from "@/features/live-chat/LiveChatWorkspace";

export default function CustomerSupportChatPage() {
  return (
    <main className="space-y-4">
      <Link
        href="/account/support"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft size={16} />
        Customer Support
      </Link>

      <LiveChatWorkspace mode="CUSTOMER" />
    </main>
  );
}

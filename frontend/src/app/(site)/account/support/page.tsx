import Link from "next/link";
import {
  Ticket,
  PlusCircle,
  MessageCircle,
  CircleHelp,
  ChevronRight,
} from "lucide-react";

const supportLinks = [
  {
    title: "My Support Tickets",
    description: "View your requests and check their status.",
    href: "/account/support/tickets",
    icon: Ticket,
  },
  {
    title: "Create New Ticket",
    description: "Submit an issue about orders, payments or delivery.",
    href: "/account/support/new-ticket",
    icon: PlusCircle,
  },
  {
    title: "Frequently Asked Questions",
    description: "Find answers to common customer questions.",
    href: "/account/support/faqs",
    icon: CircleHelp,
  },
  {
    title: "Live Chat",
    description: "Chat directly with the NOPTRIX support team.",
    href: "/account/support/chat",
    icon: MessageCircle,
  },
];

export default function CustomerSupportPage() {
  return (
    <main className="space-y-6">
      <header>
        <p className="text-sm font-medium text-muted-foreground">
          NOPTRIX CUSTOMER CARE
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">
          Customer Support
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          How can we help you today?
        </p>
      </header>

      <div className="overflow-hidden rounded-2xl border border-border bg-background divide-y divide-border">
        {supportLinks.map((item) => {
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              className="group flex min-h-[88px] items-center gap-4 px-5 py-4 transition-colors hover:bg-muted/50"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-muted text-foreground group-hover:bg-primary group-hover:text-primary-foreground">
                <Icon size={21} />
              </div>

              <div className="min-w-0 flex-1">
                <h2 className="text-sm font-semibold">{item.title}</h2>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  {item.description}
                </p>
              </div>

              <ChevronRight
                size={19}
                className="shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1"
              />
            </Link>
          );
        })}
      </div>
    </main>
  );
}

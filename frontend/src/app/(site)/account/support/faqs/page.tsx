"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Search, ChevronDown, CircleHelp, ArrowLeft } from "lucide-react";
import {
  customerSupportApi,
  type SupportFaq,
  type SupportFaqCategory,
} from "@/services/api/customer-support.api";

export default function CustomerFaqPage() {
  const [faqs, setFaqs] = useState<SupportFaq[]>([]);
  const [categories, setCategories] = useState<SupportFaqCategory[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const [faqResult, categoryResult] = await Promise.all([
          customerSupportApi.getFaqs(),
          customerSupportApi.getFaqCategories(),
        ]);

        if (active) {
          setFaqs(faqResult);
          setCategories(categoryResult);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Unable to load FAQs.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();

    return () => {
      active = false;
    };
  }, []);

  const filteredFaqs = useMemo(() => {
    const term = search.trim().toLowerCase();

    return faqs.filter((faq) => {
      const categoryId =
        typeof faq.categoryId === "string"
          ? faq.categoryId
          : faq.categoryId?._id;

      const matchesCategory = category === "all" || categoryId === category;
      const matchesSearch =
        !term ||
        faq.question.toLowerCase().includes(term) ||
        faq.answer.toLowerCase().includes(term);

      return matchesCategory && matchesSearch;
    });
  }, [faqs, search, category]);

  return (
    <main className="space-y-6">
      <Link
        href="/account/support"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft size={16} />
        Customer Support
      </Link>

      <header>
        <p className="text-sm font-medium text-muted-foreground">HELP CENTRE</p>
        <h1 className="mt-2 text-2xl font-bold">Frequently Asked Questions</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Find answers published by the NOPTRIX support team.
        </p>
      </header>

      <div className="relative">
        <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search questions and answers..."
          className="w-full rounded-xl border border-border bg-background py-3 pl-11 pr-4 text-sm outline-none focus:border-primary"
        />
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2">
        <button
          type="button"
          onClick={() => setCategory("all")}
          className={`shrink-0 rounded-full border px-4 py-2 text-xs font-semibold ${
            category === "all"
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border hover:bg-muted"
          }`}
        >
          All Topics
        </button>

        {categories.map((item) => (
          <button
            key={item._id}
            type="button"
            onClick={() => setCategory(item._id)}
            className={`shrink-0 rounded-full border px-4 py-2 text-xs font-semibold ${
              category === item._id
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border hover:bg-muted"
            }`}
          >
            {item.name}
          </button>
        ))}
      </div>

      {error && (
        <p role="alert" className="rounded-xl border border-red-500/30 p-4 text-sm text-red-600">
          {error}
        </p>
      )}

      {loading ? (
        <p className="py-10 text-center text-sm text-muted-foreground">Loading FAQs...</p>
      ) : filteredFaqs.length === 0 ? (
        <div className="rounded-2xl border border-border p-10 text-center">
          <CircleHelp size={32} className="mx-auto text-muted-foreground" />
          <h2 className="mt-3 font-semibold">No matching questions</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Try another search or contact customer support.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border divide-y divide-border">
          {filteredFaqs.map((faq) => {
            const isOpen = expanded === faq._id;

            return (
              <section key={faq._id}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setExpanded(isOpen ? null : faq._id)}
                  className="flex w-full items-center gap-3 px-5 py-4 text-left hover:bg-muted/40"
                >
                  <span className="flex-1 text-sm font-semibold">{faq.question}</span>
                  <ChevronDown
                    size={18}
                    className={`shrink-0 text-muted-foreground transition-transform ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {isOpen && (
                  <div className="border-t border-border bg-muted/20 px-5 py-4">
                    <p className="whitespace-pre-wrap text-sm leading-7 text-muted-foreground">
                      {faq.answer}
                    </p>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </main>
  );
}

"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Building2,
  Calendar,
  CreditCard,
  MessageSquare,
  Search,
  ShieldCheck,
  Ticket,
  UserRound,
  Users,
} from "lucide-react";
import type { AdminSearchResult, AdminSearchType } from "@/types/admin";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";

const fadeInUp = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.3, ease: [0.25, 0.1, 0.25, 1] },
};

const staggerContainer = {
  animate: {
    transition: {
      staggerChildren: 0.05,
    },
  },
};

interface AdminSearchClientProps {
  results: AdminSearchResult[];
  recentSearches: string[];
  initialQuery?: string;
}

const typeIcons: Record<AdminSearchType, typeof Building2> = {
  business: Building2,
  owner: Users,
  guest: UserRound,
  conversation: MessageSquare,
  booking: Calendar,
  support: Ticket,
  provider: Users,
  payment: CreditCard,
  audit: ShieldCheck,
};

const statusClasses: Record<string, string> = {
  active: "bg-success/10 text-success",
  resolved: "bg-primary/10 text-primary",
  confirmed: "bg-success/10 text-success",
  high: "bg-destructive/10 text-destructive",
  returning: "bg-accent/10 text-accent",
  succeeded: "bg-success/10 text-success",
};

export default function AdminSearchClient({
  results,
  recentSearches,
  initialQuery = "",
}: AdminSearchClientProps) {
  const t = useTranslations("AdminSearch");
  const [query, setQuery] = useState(initialQuery);
  const [typeFilter, setTypeFilter] = useState<AdminSearchType | "all">("all");

  const filters: Array<AdminSearchType | "all"> = [
    "all",
    "business",
    "guest",
    "conversation",
    "booking",
    "support",
    "provider",
    "payment",
    "audit",
  ];

  const filteredResults = useMemo(() => {
    return results.filter((result) => {
      const matchesType = typeFilter === "all" || result.type === typeFilter;
      const text = `${result.title} ${result.subtitle} ${result.matchedFields.join(" ")}`;
      const matchesSearch = text.toLowerCase().includes(query.toLowerCase());
      return matchesType && matchesSearch;
    });
  }, [query, results, typeFilter]);

  const groupedResults = useMemo(() => {
    return filteredResults.reduce<Record<AdminSearchType, AdminSearchResult[]>>(
      (groups, result) => {
        groups[result.type] = groups[result.type] || [];
        groups[result.type].push(result);
        return groups;
      },
      {} as Record<AdminSearchType, AdminSearchResult[]>,
    );
  }, [filteredResults]);

  return (
    <motion.div
      className="space-y-6"
      initial="initial"
      animate="animate"
      variants={staggerContainer}
    >
      <motion.div variants={fadeInUp}>
        <h1 className="text-2xl font-medium text-foreground">{t("title")}</h1>
        <p className="mt-1 text-muted-foreground">{t("subtitle")}</p>
      </motion.div>

      <motion.div
        className="rounded-xl border border-border bg-card p-5"
        variants={fadeInUp}
      >
        <div className="relative">
          <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t("placeholder")}
            className="h-12 border-0 bg-secondary/60 pl-12 text-base"
            autoFocus
          />
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {filters.map((filter) => (
            <button
              key={filter}
              onClick={() => setTypeFilter(filter)}
              className={`rounded-md px-3 py-1.5 text-sm transition-colors ${
                typeFilter === filter
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-muted-foreground hover:text-foreground"
              }`}
            >
              {filter === "all" ? t("filters.all") : t(`entities.${filter}`)}
            </button>
          ))}
        </div>
      </motion.div>

      <motion.div
        className="grid gap-4 lg:grid-cols-[1fr_18rem]"
        variants={fadeInUp}
      >
        <div className="space-y-4">
          {filteredResults.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center text-muted-foreground">
              {t("empty")}
            </div>
          ) : (
            Object.entries(groupedResults).map(([type, group]) => {
              const Icon = typeIcons[type as AdminSearchType];

              return (
                <section
                  key={type}
                  className="overflow-hidden rounded-xl border border-border bg-card"
                >
                  <div className="flex items-center gap-2 border-b border-border px-5 py-3">
                    <Icon className="h-4 w-4 text-primary" />
                    <h2 className="font-medium text-foreground">
                      {t(`entities.${type}`)}
                    </h2>
                    <Badge variant="secondary">{group.length}</Badge>
                  </div>
                  <div className="divide-y divide-border">
                    {group.map((result) => {
                      const ResultIcon = typeIcons[result.type];

                      return (
                        <Link
                          key={result.id}
                          href={result.href}
                          className="flex items-start gap-4 px-5 py-4 transition-colors hover:bg-secondary/40"
                        >
                          <div className="mt-0.5 flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-primary/10 to-accent/10">
                            <ResultIcon className="h-5 w-5 text-primary" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="font-medium text-foreground">
                                {result.title}
                              </p>
                              <Badge
                                className={
                                  statusClasses[result.status] ||
                                  "bg-muted text-muted-foreground"
                                }
                              >
                                {result.status}
                              </Badge>
                            </div>
                            <p className="mt-1 text-sm text-muted-foreground">
                              {result.subtitle}
                            </p>
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {result.matchedFields.map((field) => (
                                <span
                                  key={field}
                                  className="rounded bg-secondary px-2 py-0.5 text-[11px] text-muted-foreground"
                                >
                                  {field}
                                </span>
                              ))}
                            </div>
                          </div>
                          <span className="whitespace-nowrap text-xs text-muted-foreground">
                            {result.updatedAt}
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                </section>
              );
            })
          )}
        </div>

        <aside className="rounded-xl border border-border bg-card p-5">
          <h2 className="font-medium text-foreground">{t("recent.title")}</h2>
          <div className="mt-4 space-y-2">
            {recentSearches.map((item) => (
              <button
                key={item}
                onClick={() => setQuery(item)}
                className="block w-full rounded-md bg-secondary/50 px-3 py-2 text-left text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                {item}
              </button>
            ))}
          </div>
        </aside>
      </motion.div>
    </motion.div>
  );
}

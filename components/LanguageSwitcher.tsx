"use client";

import { Globe } from "lucide-react";
import { useLocale } from "next-intl";
import { useSearchParams } from "next/navigation";
import { usePathname, useRouter } from "@/i18n/navigation";
import {
  localeCookieMaxAge,
  localeCookieName,
  routing,
  type Locale,
} from "@/i18n/routing";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

const languages: Array<{
  locale: Locale;
  label: string;
  shortLabel: string;
}> = [
  { locale: "en", label: "English", shortLabel: "EN" },
  { locale: "es", label: "Español", shortLabel: "ES" },
  { locale: "ar", label: "العربية", shortLabel: "AR" },
];

export default function LanguageSwitcher({
  className,
}: {
  className?: string;
}) {
  const locale = useLocale() as Locale;
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  const handleLocaleChange = (nextLocale: string) => {
    if (
      nextLocale === locale ||
      !routing.locales.includes(nextLocale as Locale)
    ) {
      return;
    }

    const queryString = searchParams.toString();
    const href = queryString ? `${pathname}?${queryString}` : pathname;

    document.cookie = `${localeCookieName}=${nextLocale}; path=/; max-age=${localeCookieMaxAge}; SameSite=Lax`;
    router.replace(href, { locale: nextLocale as Locale, scroll: false });
  };

  return (
    <Select value={locale} onValueChange={handleLocaleChange}>
      <SelectTrigger
        aria-label="Change language"
        className={cn("h-9 w-[132px] gap-2 bg-background/80", className)}
      >
        <Globe className="h-4 w-4 shrink-0 text-muted-foreground" />
        <SelectValue>
          {languages.find((language) => language.locale === locale)?.shortLabel}
        </SelectValue>
      </SelectTrigger>
      <SelectContent align="end">
        {languages.map((language) => (
          <SelectItem key={language.locale} value={language.locale}>
            {language.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

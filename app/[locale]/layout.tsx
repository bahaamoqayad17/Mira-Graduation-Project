import type { Metadata } from "next";
import "../globals.css";
import { hasLocale } from "next-intl";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, setRequestLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/hooks/use-theme";
import { routing } from "@/i18n/routing";
import "react-phone-number-input/style.css";

const siteUrl = new URL(
  process.env.NEXT_PUBLIC_SITE_URL || "https://textmira.com",
);
const isSearchIndexable = process.env.NEXT_PUBLIC_INDEX_SITE === "true";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });

  return {
    metadataBase: siteUrl,
    title: {
      default: t("defaultTitle"),
      template: t("titleTemplate"),
    },
    applicationName: t("applicationName"),
    description: t("description"),
    keywords: t("keywords").split(",").map(k => k.trim()),
    openGraph: {
      title: t("defaultTitle"),
      description: t("description"),
      url: "/",
      siteName: t("applicationName"),
      type: "website",
    },
    alternates: {
      canonical: "/",
    },
    robots: {
      index: isSearchIndexable,
      follow: isSearchIndexable,
    },
    twitter: {
      card: "summary",
      title: t("defaultTitle"),
      description: t("description"),
    },
    icons: {
      icon: "/logo.png",
    },
  };
}


export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);

  const messages = await getMessages();
  const direction = locale === "ar" ? "rtl" : "ltr";

  return (
    <NextIntlClientProvider messages={messages}>
      <TooltipProvider>
        <ThemeProvider>
          <div
            lang={locale}
            dir={direction}
            className="antialiased message-scrollbar"
            suppressHydrationWarning
          >
            <Toaster />
            <Sonner />
            {children}
          </div>
        </ThemeProvider>
      </TooltipProvider>
    </NextIntlClientProvider>
  );
}

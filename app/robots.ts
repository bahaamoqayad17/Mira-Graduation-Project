import type { MetadataRoute } from "next";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://textmira.com";
const isSearchIndexable = process.env.NEXT_PUBLIC_INDEX_SITE === "true";

export default function robots(): MetadataRoute.Robots {
  if (!isSearchIndexable) {
    return {
      rules: [
        {
          userAgent: "*",
          disallow: "/",
        },
      ],
    };
  }

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin/",
          "/api/",
          "/dashboard/",
          "/feedback/",
          "/forget-password",
          "/login",
          "/onboarding",
          "/register",
          "/register-old",
          "/reset-password",
        ],
      },
    ],
    sitemap: `${siteUrl.replace(/\/+$/, "")}/sitemap.xml`,
  };
}

import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

// Only the pages meant to be found in search. Checkout, confirmation and admin are left out.
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: `${SITE.url}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${SITE.url}/inspection`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE.url}/faq`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
  ];
}

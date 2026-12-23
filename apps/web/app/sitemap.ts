import type { MetadataRoute } from "next";

import { catalogue } from "@/lib/catalogue";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/components", ...catalogue.map((entry) => `/${entry.slug}`)].map((path) => ({
    url: `${SITE_URL}${path}`,
  }));
}

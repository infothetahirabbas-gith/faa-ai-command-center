import type { MetadataRoute } from "next";

// Internal command center: do not invite indexing. No sitemap is published
// for this application by design.
export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: "*", disallow: "/" }] };
}

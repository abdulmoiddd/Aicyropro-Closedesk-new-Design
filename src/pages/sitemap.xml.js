// /sitemap.xml: every public, indexable page of the marketing site.
// Add a page here when you add a public route (and to /llms.txt).
import { SITE_URL } from "../components/Essential/Seo";

// Per-page lastmod: bump a page's date only when its content changes meaningfully.
// (Google ignores lastmod that is not accurate, and ignores changefreq/priority entirely.)
const LAST_MODIFIED = "2026-12-02";
const PAGES = [
  { path: "/", lastmod: LAST_MODIFIED },
  { path: "/closedesk-vs-answering-service", lastmod: LAST_MODIFIED },
  { path: "/free-website-audit", lastmod: LAST_MODIFIED },
  { path: "/ai-answering-service-for-plumbers", lastmod: "2026-12-04" },
  { path: "/about", lastmod: "2026-12-04" },
  // Legal pages: set to the real "last updated" date of each policy (TO CONFIRM)
  { path: "/privacy", lastmod: LAST_MODIFIED },
  { path: "/terms", lastmod: LAST_MODIFIED },
  { path: "/cookie", lastmod: LAST_MODIFIED },
];

function buildSitemap() {
  const urls = PAGES.map(
    (p) => `  <url>
    <loc>${SITE_URL}${p.path === "/" ? "/" : p.path}</loc>
    <lastmod>${p.lastmod}</lastmod>
  </url>`
  ).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;
}

export async function getServerSideProps({ res }) {
  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=3600, s-maxage=86400");
  res.write(buildSitemap());
  res.end();
  return { props: {} };
}

export default function Sitemap() {
  return null;
}

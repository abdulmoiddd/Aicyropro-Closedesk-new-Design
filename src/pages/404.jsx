// src/pages/404.jsx
// Branded 404: still returns a real 404 status (static page), keeps visitors and
// crawlers moving to the pages that matter, and stays out of the index.
import Link from "next/link";
import Seo from "@/components/Essential/Seo";
import SiteLayout from "@/components/Site/SiteLayout";

export default function NotFound() {
  return (
    <SiteLayout mainClassName="page">
      <Seo title="Page not found | CloseDesk by Aicyro" description="" noindex />
      <section className="wrap col" style={{ gap: 18, padding: "96px 0" }}>
        <h1>Page not found</h1>
        <p>That page does not exist or has moved. These pages will help:</p>
        <p>
          <Link href="/">CloseDesk home</Link> · <Link href="/free-website-audit">Free lead audit</Link> ·{" "}
          <Link href="/closedesk-vs-answering-service">CloseDesk vs. an answering service</Link>
        </p>
      </section>
    </SiteLayout>
  );
}

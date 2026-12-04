// src/components/Site/SiteFooter.jsx
// Footer from the design file. Terms has one URL (/terms); /termofuse redirects to it.
import Link from "next/link";
import { BRAND } from "@/config/brand";

export default function SiteFooter() {
  return (
    <footer className="night">
      <div className="wrap">
        <span>© 2026 Aicyro. CloseDesk and Pulse are products of Aicyro. Your leads and conversations belong to you.</span>
        <nav aria-label="Footer">
          <Link href="/closedesk-vs-answering-service">CloseDesk vs. answering service</Link>
          <Link href="/ai-answering-service-for-plumbers">AI answering service for plumbers</Link>
          <Link href="/about">About</Link>
          <Link href="/free-website-audit">Free lead audit</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
          <Link href="/cookie">Cookies</Link>
        </nav>
        <address style={{ fontStyle: "normal" }}>
          Aicyro Solutions, Islamabad, Pakistan · <a href={`mailto:${BRAND.contactEmail}`}>{BRAND.contactEmail}</a>
        </address>
      </div>
    </footer>
  );
}

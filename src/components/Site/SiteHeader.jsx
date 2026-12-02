// src/components/Site/SiteHeader.jsx
// Header from the design file. The hash-router buttons (data-go / data-scroll) are
// now real links: in-page anchors on the homepage, /#section elsewhere.
// variant="minimal" shows the logo only (the audit page has no site nav).
import Link from "next/link";
import BrandMark from "./BrandMark";

export const AUDIT_PATH = "/free-website-audit";

export default function SiteHeader({ variant = "full", onHome = false }) {
  const anchor = (id) => (onHome ? `#${id}` : `/#${id}`);

  return (
    <header className="top">
      <div className="wrap">
        <Link href="/" className="brand" aria-label="CloseDesk by Aicyro, home">
          <BrandMark />
          <span className="brand__word">
            Close<span>Desk</span>
          </span>
        </Link>
        {variant === "full" && (
          <nav aria-label="Main">
            <a className="navlink" href={anchor("demo")}>See it work</a>
            <a className="navlink" href={anchor("offer")}>Pricing</a>
            <a className="navlink" href={anchor("compare")}>Compare</a>
            <Link className="btn" href={AUDIT_PATH} data-audit-section="header">
              Get my free lead audit
            </Link>
          </nav>
        )}
      </div>
    </header>
  );
}

// src/components/Site/SiteLayout.jsx
// Wraps a public page in the .cd scope (see src/styles/cd-site.css) with the
// design's header and footer and a keyboard skip link.
import SiteHeader from "./SiteHeader";
import SiteFooter from "./SiteFooter";
import Motion from "./Motion";

export default function SiteLayout({ children, headerVariant = "full", onHome = false, mainClassName }) {
  return (
    <div className="cd">
      <a className="skip" href="#main">Skip to content</a>
      <SiteHeader variant={headerVariant} onHome={onHome} />
      <main id="main" className={mainClassName}>
        {children}
      </main>
      <SiteFooter />
      <Motion />
    </div>
  );
}

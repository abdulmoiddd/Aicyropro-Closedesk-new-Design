// src/components/Site/LegalLayout.jsx
// Privacy, Terms and Cookies keep their document styling (.site, legal.css) but use
// the new site header and footer. The header bar and footer sit in their own .cd
// scopes so the site styles never touch the document text.
import SiteHeader from "./SiteHeader";
import SiteFooter from "./SiteFooter";

export default function LegalLayout({ children }) {
  return (
    <>
      <div className="cd cd--bar cd--bar-top">
        <a className="skip" href="#main">Skip to content</a>
        <SiteHeader />
      </div>
      <div className="site">{children}</div>
      <div className="cd cd--bar">
        <SiteFooter />
      </div>
    </>
  );
}

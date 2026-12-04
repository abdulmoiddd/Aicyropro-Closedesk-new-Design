// src/pages/_document.jsx
import { Html, Head, Main, NextScript } from "next/document";

export default function Document() {
  return (
    <Html lang="en-US">
      <Head>
        {/* --- Google Search Console Verification --- */}
        <meta name="google-site-verification" content="RU9Mmnrs0B-77ZemnbfT7X6KPyc9AF_AszHUc8m9mYo" />
      </Head>
      <body>
        {/* The public site is light only (handoff doc, section 3), so the old
            visitor dark-theme switch is no longer applied here. Pulse (/lg)
            applies its own theme through ThemeProvider. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `document.documentElement.classList.add("js");`,
          }}
        />
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}

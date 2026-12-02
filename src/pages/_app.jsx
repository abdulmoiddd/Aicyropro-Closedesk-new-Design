// src/pages/_app.jsx
// Two shells:
//  - Internal routes (Pulse dashboard /lg, /logs, /embed, /e2e-report) keep the
//    multi-tenant engine shell with ThemeProvider, exactly as before.
//  - Public pages (/, /free-website-audit, /founding25, legal pages) render the
//    CloseDesk site. No page-transition library, smooth-scroll library or theme
//    listener here: the design is light only and every kilobyte counts toward the
//    mobile Lighthouse target (handoff doc, section 3).
import React, { useEffect } from "react";
import { useRouter } from "next/router";
import Head from "next/head";
import "@/styles/globals.css";
import { fontVariables } from "../lib/fonts";
import RootLayout from "../components/Essential/RootLayout";
import ThemeProvider from "../Closedesk/ThemeProvider";
import GlobalActivityTracker from "../Closedesk/GlobalActivityTracker";
import CookieConsentBanner from "../components/Essential/CookieConsentBanner";
import SiteAnalytics from "../components/Site/SiteAnalytics";
import { trackVisit } from "../lib/activityTracker";
import { isInternalPath } from "../lib/routeScopes";
import { generateCorrelationId } from "../lib/tracer";
import { createWebsiteLogger } from "../lib/loggerPresets";

const routerLogger = createWebsiteLogger("AppRouter");

export default function App({ Component, pageProps }) {
  const router = useRouter();
  const isInternalRoute = isInternalPath(router.pathname);

  useEffect(() => {
    if (isInternalRoute) return;

    if (router.isReady) {
      const initialPageTxId = generateCorrelationId();
      routerLogger.info("navigation", "page_loaded", {
        correlation: { correlation_id: initialPageTxId },
        context: { endpoint: router.pathname },
      });
      trackVisit(router.pathname, initialPageTxId);
    }

    const handleRouteChange = (url) => {
      if (isInternalPath(url)) return;
      const routeTxId = generateCorrelationId();
      routerLogger.info("navigation", "page_loaded", {
        correlation: { correlation_id: routeTxId },
        context: { endpoint: url },
      });
      trackVisit(url, routeTxId);
    };

    router.events.on("routeChangeComplete", handleRouteChange);
    return () => router.events.off("routeChangeComplete", handleRouteChange);
  }, [router.isReady, router.pathname, isInternalRoute, router.events]);

  // Internal routes render exactly as in the multi-tenant engine.
  if (isInternalRoute) {
    return (
      <ThemeProvider>
        {/* Operator screens, logs, embeds and QA reports never belong in search results */}
        <Head>
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <meta name="robots" content="noindex, nofollow" />
        </Head>
        {/* Font variables only; display: contents keeps the layout untouched */}
        <div className={fontVariables} style={{ display: "contents" }}>
          <RootLayout>
            <Component {...pageProps} />
          </RootLayout>
        </div>
      </ThemeProvider>
    );
  }

  return (
    <>
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
      </Head>
      <div className={fontVariables} style={{ display: "contents" }}>
        <RootLayout>
          <GlobalActivityTracker />
          <Component {...pageProps} />
          <SiteAnalytics />
          <CookieConsentBanner />
        </RootLayout>
      </div>
    </>
  );
}

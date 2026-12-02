// src/lib/fonts.js
// Self-hosted fonts (next/font): no request to Google at runtime, preloaded, no layout shift.
// Brand rules (handoff doc, section 3): headings Bricolage Grotesque 700, body the
// system font stack, labels and timestamps IBM Plex Mono.
import { Bricolage_Grotesque, IBM_Plex_Mono, Instrument_Sans } from "next/font/google";

// Variable font: one file covers the 500 and 700 weights the design uses.
export const displayFont = Bricolage_Grotesque({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-site-display",
});

export const monoFont = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
  variable: "--font-site-mono",
});

// Body face of the legal pages and the chatbot widget. Not needed for first paint.
export const bodyFont = Instrument_Sans({
  subsets: ["latin"],
  display: "swap",
  preload: false,
  variable: "--font-site-body",
});

export const fontVariables = `${displayFont.variable} ${monoFont.variable} ${bodyFont.variable}`;

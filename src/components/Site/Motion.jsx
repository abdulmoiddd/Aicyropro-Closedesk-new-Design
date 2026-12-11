// src/components/Site/Motion.jsx
// Scroll-reveal for the public site, kept tiny on purpose (no animation or smooth-scroll
// library; see the note in _app.jsx). It is progressive enhancement:
//  - The server-rendered HTML is fully visible, so crawlers and no-JS visitors see everything.
//  - Only elements that start BELOW the fold get the hidden state (class "rv"), so nothing
//    above the fold flashes. They fade up once, when they scroll into view ("rv-in").
//  - Visitors who prefer reduced motion get no hidden state at all.
//  - Looping waveform bars pause while off screen so they cost nothing.
import { useEffect } from "react";

const REVEAL = [
  ".band .intro",
  ".band .modes > li",
  ".band .rail > li",
  ".band .doubt",
  ".band .tablewrap",
  ".band .demo",
  ".band .calc",
  ".band .proofgrid > *",
  ".offer__grid > *",
  ".article > section",
  ".final .wrap > *",
  ".doc__body > *",
].map((s) => `.cd ${s}`).join(",");

export default function Motion() {
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cleanups = [];

    // Pause looping animations that are off screen
    if ("IntersectionObserver" in window) {
      const loops = document.querySelectorAll(".cd .wave");
      if (loops.length) {
        const io = new IntersectionObserver((entries) => {
          entries.forEach((e) => e.target.classList.toggle("is-offscreen", !e.isIntersecting));
        });
        loops.forEach((el) => io.observe(el));
        cleanups.push(() => io.disconnect());
      }
    }

    if (!reduce && "IntersectionObserver" in window) {
      const vh = window.innerHeight;
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => {
            if (!e.isIntersecting) return;
            e.target.classList.add("rv-in");
            io.unobserve(e.target);
          });
        },
        { rootMargin: "0px 0px -8% 0px", threshold: 0.06 }
      );
      const seen = new Map(); // parent -> next sibling index, for a short stagger inside a group
      const pending = new Set();
      document.querySelectorAll(REVEAL).forEach((el) => {
        if (el.getBoundingClientRect().top < vh) return; // already in view: leave it alone
        const i = seen.get(el.parentNode) || 0;
        seen.set(el.parentNode, i + 1);
        el.style.setProperty("--rv-i", String(Math.min(i, 5)));
        el.classList.add("rv");
        io.observe(el);
        pending.add(el);
      });

      // A fast scroll or an anchor jump can skip past elements without them ever intersecting.
      // Reveal anything now above the viewport at once (no animation) so it is never left hidden.
      let sweepTimer = 0;
      const sweep = () => {
        sweepTimer = 0;
        const gone = [];
        pending.forEach((el) => {
          if (el.classList.contains("rv-in")) pending.delete(el);
          else if (el.getBoundingClientRect().bottom < 0) gone.push(el);
        });
        gone.forEach((el) => {
          el.classList.add("rv-in", "rv-skip");
          io.unobserve(el);
          pending.delete(el);
        });
      };
      const onScroll = () => {
        if (!sweepTimer && pending.size) sweepTimer = setTimeout(sweep, 160);
      };
      window.addEventListener("scroll", onScroll, { passive: true });

      cleanups.push(() => {
        clearTimeout(sweepTimer);
        window.removeEventListener("scroll", onScroll);
        io.disconnect();
        document.querySelectorAll(".cd .rv").forEach((el) => el.classList.add("rv-in", "rv-skip"));
      });
    }

    return () => cleanups.forEach((fn) => fn());
  }, []);

  return null;
}

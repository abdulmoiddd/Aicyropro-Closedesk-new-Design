// src/components/Site/ChatLauncher.jsx
// Handoff doc, section 2: keep the chat, collapse it to a small icon, keep it clear
// of buttons, never auto-open.
// The full chatbot (and Firebase with it) loads only when the visitor presses the
// icon, which keeps it out of the first page load. While any link, button or field
// sits underneath the icon, the icon steps aside (html.cd-chat-yield).
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";

const loadChatbot = () => import("@/Closedesk/Chatbot/AicyroChatbot");

function ChatIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
    </svg>
  );
}

const AicyroChatbot = dynamic(loadChatbot, {
  ssr: false,
  loading: () => (
    <button type="button" className="cd-chat" aria-label="Opening chat" aria-busy="true" disabled>
      <ChatIcon />
    </button>
  ),
});

const INTERACTIVE = "a[href], button, input, select, textarea, label, summary, [role='tab'], [role='button']";
const OWN = ".cd-chat, .cdw";

/** Adds html.cd-chat-yield while an interactive element is under the launcher. */
function useYieldToControls() {
  useEffect(() => {
    let queued = false;
    const root = document.documentElement;

    const check = () => {
      queued = false;
      const w = window.innerWidth;
      const h = window.innerHeight;
      // Launcher box: 48 px square, 12 px from the bottom-right corner.
      const points = [
        [w - 36, h - 36],
        [w - 56, h - 56],
        [w - 16, h - 56],
        [w - 56, h - 16],
        [w - 16, h - 16],
      ];
      let covered = false;
      for (const [x, y] of points) {
        const stack = document.elementsFromPoint(x, y);
        const under = stack.find((el) => !el.closest(OWN));
        if (under && under.closest(INTERACTIVE)) {
          covered = true;
          break;
        }
      }
      root.classList.toggle("cd-chat-yield", covered);
    };
    // elementsFromPoint forces a style and layout pass, so never run it every scroll frame.
    // Wait until scrolling pauses (and at most about 6 times a second while it continues).
    let timer = 0;
    let last = 0;
    const schedule = () => {
      if (queued) return;
      queued = true;
      clearTimeout(timer);
      const wait = Math.max(120, 160 - (performance.now() - last));
      timer = setTimeout(() => {
        last = performance.now();
        requestAnimationFrame(check);
      }, wait);
    };

    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      root.classList.remove("cd-chat-yield");
    };
  }, []);
}

export default function ChatLauncher({ tenantId = "default" }) {
  const [open, setOpen] = useState(false);
  useYieldToControls();

  if (open) return <AicyroChatbot tenantId={tenantId} siteMode startOpen />;

  return (
    <button
      type="button"
      className="cd-chat"
      aria-label="Open chat"
      onPointerEnter={loadChatbot}
      onFocus={loadChatbot}
      onClick={() => setOpen(true)}
    >
      <ChatIcon />
    </button>
  );
}

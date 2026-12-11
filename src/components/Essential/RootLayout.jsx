// src/components/Essential/RootLayout.jsx (was src/pages/layout.jsx, which also made a public /layout route)
import { useRouter } from "next/router";
import ChatLauncher from "@/components/Site/ChatLauncher";
import { isInternalPath } from "@/lib/routeScopes";

// The marketing site is Aicyro's own (default) tenant.
const SITE_TENANT_ID = "default";

export default function RootLayout({ children }) {
  const router = useRouter();

  // Public pages get the chat as a small icon that loads the chatbot on press.
  // Never on the dashboard, logs, embeds (which render their own chatbot) or reports.
  const showChat = !isInternalPath(router.pathname);

  return (
    <>
      {children}
      {showChat && <ChatLauncher tenantId={SITE_TENANT_ID} />}
    </>
  );
}

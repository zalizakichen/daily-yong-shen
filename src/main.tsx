import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Analytics } from "@vercel/analytics/react";
import App from "./App";
import { registerPushServiceWorker } from "./utils/pushNotifications";
import { installScrollLock } from "./utils/scrollLock";
import { trackSiteVisit } from "./utils/visitTracking";
import "./styles/theme.css";
import "./styles/global.css";

installScrollLock();
void registerPushServiceWorker();
trackSiteVisit(window.location.pathname || "/");

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
    <Analytics />
  </StrictMode>,
);

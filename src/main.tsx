import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Analytics } from "@vercel/analytics/react";
import App from "./App";
import InteractionHaptics from "./components/InteractionHaptics";
import { registerPushServiceWorker } from "./utils/pushNotifications";
import { installScrollLock } from "./utils/scrollLock";
import "./styles/theme.css";
import "./styles/global.css";

installScrollLock();
void registerPushServiceWorker();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <InteractionHaptics />
    <App />
    <Analytics />
  </StrictMode>,
);

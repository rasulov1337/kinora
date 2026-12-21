import { LanguageProvider } from "@/i18n/LanguageProvider.tsx";
import { createRoot } from "react-dom/client";
import { ReactFlowProvider } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import "@fontsource-variable/manrope";
import "@/styles/tokens.css";
import "@/styles/global.css";
import { App } from "@/app/App.tsx";

createRoot(document.getElementById("root")!).render(
  <ReactFlowProvider>
    <LanguageProvider>
      <App />
    </LanguageProvider>
  </ReactFlowProvider>,
);

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js").catch((error: unknown) => {
    console.warn("Kinora offline setup failed", error);
  });
}

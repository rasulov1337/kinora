import React from "react";
import { createRoot } from "react-dom/client";
import { ReactFlowProvider } from "@xyflow/react";
import { App } from "@/app/App.jsx";
import "@xyflow/react/dist/style.css";
import "@fontsource-variable/manrope";
import "@/styles/global.css";

createRoot(document.getElementById("root")).render(
  <ReactFlowProvider>
    <App />
  </ReactFlowProvider>,
);

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./ui/App";
import "./ui/app.css";

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root element");

// The template's telemetry, error reporting and feature-flag clients are gone on purpose: the
// page makes no request after it loads (AC-26).
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root element");

// The page's own UI replaces this placeholder. The template's telemetry, error reporting and
// feature-flag clients are gone on purpose: the page makes no request after it loads (AC-26).
createRoot(root).render(
  <StrictMode>
    <main>
      <h1>Temperature Converter</h1>
    </main>
  </StrictMode>,
);

import { ThemeProvider } from "@klhapp/theme/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider
      defaultMode="system"
      themes={["default", "rose", "ocean", "forest"] as const}
    >
      <App />
    </ThemeProvider>
  </StrictMode>,
);

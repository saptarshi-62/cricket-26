import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import CricketGameUI from "@/components/game/CricketGame";

const el = document.getElementById("root");
if (el) {
  createRoot(el).render(
    <StrictMode>
      <CricketGameUI />
    </StrictMode>,
  );
}

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import GoogleAuthRoot from "./components/GoogleAuthRoot";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <GoogleAuthRoot />
  </StrictMode>
);

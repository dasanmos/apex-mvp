import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import Sesion from "./auth/Sesion.jsx";
import "./App.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Sesion>
      <App />
    </Sesion>
  </StrictMode>
);

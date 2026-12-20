import React from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import {t} from "./i18n";
import "./styles.css";

document.documentElement.style.setProperty("--dealers", `url("${import.meta.env.BASE_URL}assets/cinematic/characters/noir-gambler-atlas-alpha.png")`);

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <React.Suspense fallback={<div className="scene-loading" role="status">{t("Loading table…")}</div>}><App /></React.Suspense>
  </React.StrictMode>
);

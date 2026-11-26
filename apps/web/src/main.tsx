import React from "react";
import { createRoot } from "react-dom/client";
import { smokeTest } from "@notediff/core";
import "./styles.css";

const result = smokeTest();

function App() {
  return (
    <main className="app">
      <h1>NoteDiff</h1>
      <p className="tagline">Local-first side-by-side Markdown diff</p>
      <p className="status">Core: {result.message} ({result.ok ? "ok" : "error"})</p>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

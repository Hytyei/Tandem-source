import { render } from "preact";
import "./style.css";
import { App } from "./App";
import { boot } from "./store";

boot();
if (import.meta.env.DEV && location.hash.startsWith("#/smoke/")) {
  // dev-only: open one game on its own (never in the production build)
  import("./games/smoke").then((m) => m.mountSmoke(document.getElementById("root")!));
} else render(<App />, document.getElementById("root")!);

// Offline shell + automatic updates: the new version is picked up on the next launch.
if ("serviceWorker" in navigator && import.meta.env.PROD) {
  navigator.serviceWorker?.register("/app/sw.js", { scope: "/app/" }).catch(() => {});
}
try { navigator.storage?.persist?.(); } catch { /* ignore */ }

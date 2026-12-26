import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import "./index.css";
import loadApp from "./App";

const root = document.getElementById("root")!;
void loadApp().then((page) => {
  if (page === null) return;
  const tree = <StrictMode>{page}</StrictMode>;
  if (root.dataset.rendered === "app") hydrateRoot(root, tree);
  else createRoot(root).render(tree);
}).catch((error: unknown) => {
  console.error("Godafe route could not load", error);
  // Preserve server-generated content if a route chunk fails to download.
  const notice = document.createElement("p");
  notice.setAttribute("role", "alert");
  notice.className = "shell py-4 text-warn";
  notice.textContent = "Interactive tools could not load. Refresh the page to try again.";
  root.prepend(notice);
});

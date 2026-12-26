import { renderToString } from "react-dom/server";
import loadApp from "./App";
import { setBuildPath } from "./routeContext";

export async function renderRoute(pathname: string) {
  setBuildPath(pathname);
  const tree = await loadApp();
  if (!tree) throw new Error("Unexpected redirect for " + pathname);
  return renderToString(tree);
}

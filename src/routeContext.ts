// Build-time routes are rendered sequentially; in the browser the actual URL wins.
let buildPath = "/";
export function setBuildPath(path: string) { buildPath = path; }
export function getPathname() { return typeof window === "undefined" ? buildPath : window.location.pathname; }

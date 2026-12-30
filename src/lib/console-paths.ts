/**
 * Console pages (staff and college-admin dashboards) render none of the public site's chrome: header, footer,
 * compare tray, visitor tracking. Plain path matching with no Next or server APIs, so middleware (edge) and
 * client components can both use it.
 */
export const CONSOLE_PATHS = ["/admin", "/college-admin", "/college/dashboard", "/consultant"];

export const isConsolePath = (path: string) => CONSOLE_PATHS.some((p) => path === p || path.startsWith(`${p}/`));

/** Also without the site's chrome: the small sign-in window the browser extension opens. */
export const hidesPublicChrome = (path: string) => isConsolePath(path) || path === "/connect-extension";

/**
 * Window events shared with the browser extension's portal-login-bridge.js, which runs on this site only.
 * The extension answers PING with READY; LOGIN carries the extension's own token pair.
 */
export const EXTENSION_LOGIN_EVENT = "formpoint-portal-login";
export const EXTENSION_PING_EVENT = "formpoint-extension-ping";
export const EXTENSION_READY_EVENT = "formpoint-extension-ready";

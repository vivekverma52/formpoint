/** Only same-site paths, so a crafted ?next= can't send people to another website after sign-in. */
export function safeNext(raw: string | null | undefined) {
  const v = raw ?? "";
  return v.startsWith("/") && !v.startsWith("//") && !v.startsWith("/\\") && !v.startsWith("/api/") ? v : "/";
}

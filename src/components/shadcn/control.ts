/**
 * Shared control look: shadcn input with FormPoint focus ring.
 * Lives outside field.tsx on purpose: field.tsx is a client module, and a Server Component that imports a plain
 * string from a client module gets a client reference instead of the string, so the classes silently vanish.
 * Server pages import it from here; client code may use either.
 */
export const controlClass =
  "h-10 w-full min-w-0 rounded-lg border border-input bg-background/60 px-3 text-[15px] text-foreground shadow-xs transition-[border-color,box-shadow,background-color] outline-none placeholder:text-faint hover:border-faint focus-visible:border-primary focus-visible:bg-card focus-visible:ring-4 focus-visible:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:border-destructive aria-invalid:ring-destructive/15";

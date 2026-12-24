/** Shared looks for header controls and the menus they open, so every control matches. */
export const controlClass =
  "flex h-10 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-sm font-medium text-ink hover:border-healthy data-[state=open]:border-ink tap:h-11";

export const menuClass = "z-40 min-w-48 rounded-lg border border-line bg-surface p-1 text-sm text-ink shadow-lg";

export const optionClass =
  "flex h-10 w-full cursor-pointer items-center gap-2 rounded-md px-3 text-left outline-none data-[highlighted]:bg-ground hover:bg-ground tap:h-11";

/** The way back: solid, so it is the first control a person finds. */
export const backClass =
  "flex h-11 shrink-0 items-center gap-2 rounded-lg bg-demand-5 px-4 text-sm font-semibold text-surface shadow-panel hover:bg-demand-4";

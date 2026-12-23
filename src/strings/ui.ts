/** Menu screen copy. Short, direct and a little dry; the teammates carry the jokes. */
const menu = {
  title: 'Sprint Survivors',
  tagline: 'Three minutes. Hundreds of quick tasks.',
  start: 'Start sprint',
  startHint: 'Coming soon',
} as const;

/** All user-facing UI text, kept in one module so localization stays possible later. */
export const ui = { menu } as const;

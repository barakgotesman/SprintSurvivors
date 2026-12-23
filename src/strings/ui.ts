/** Menu screen copy. Short, direct and a little dry; the teammates carry the jokes. */
const menu = {
  title: 'Sprint Survivors',
  tagline: 'Three minutes. Hundreds of quick tasks.',
  start: 'Start sprint',
} as const;

/** Run screen copy: HUD labels, pause and loading. */
const run = {
  pause: 'Pause',
  paused: 'Paused',
  resume: 'Resume',
  quit: 'Quit to menu',
  loading: 'Setting up the office...',
  level: 'Level',
  tasksClosed: 'Tasks closed',
  timeLeft: 'Time left',
  storyPoints: 'Story points',
  errorTitle: 'The sprint hit a snag',
  backToMenu: 'Back to menu',
} as const;

/** Sprint Retro (level-up) copy. */
const retro = {
  title: 'Sprint Retro',
  subtitle: 'Pick one improvement',
  isNew: 'NEW',
  keysHint: 'Press 1, 2 or 3',
  level: 'Level',
} as const;

/** Results screen copy. */
const results = {
  won: 'Sprint survived!',
  lost: 'Sprint failed',
  wonLine: 'Every task closed. Somehow.',
  lostLine: 'The backlog wins this time.',
  survived: 'Time survived',
  tasks: 'Tasks closed',
  level: 'Level reached',
  seed: 'Seed',
  playAgain: 'Play again',
  menu: 'Menu',
} as const;

/** Shown by the error boundary when something crashes outside the engine. */
const errors = {
  title: 'Something went wrong',
  body: 'The game hit an unexpected problem. Your progress is safe.',
  back: 'Back to menu',
} as const;

/** All user-facing UI text, kept in one module so localization stays possible later. */
export const ui = { menu, run, retro, results, errors } as const;

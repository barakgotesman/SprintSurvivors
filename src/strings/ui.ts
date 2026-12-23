/** Menu screen copy. Short, direct and a little dry; the teammates carry the jokes. */
const menu = {
  title: 'Sprint Survivors',
  tagline: 'Five stages. Hundreds of quick tasks.',
  start: 'PLAY',
  settings: 'Settings',
  howTo: 'How to play',
  titleTop: 'Sprint',
  titleBottom: 'Survivors',
} as const;

/** Settings dialog copy. */
const settings = {
  title: 'Settings',
  close: 'Close',
  reducedMotion: 'Reduce motion',
  reducedMotionHint: 'Calmer effects: no red flashes or camera shake.',
  screenShake: 'Screen shake',
  screenShakeHint: 'The camera jolts when you take a hit.',
  damageNumbers: 'Damage numbers',
  damageNumbersHint: 'Numbers pop up when you hit a teammate.',
} as const;

/** How-to-play dialog copy. */
const howTo = {
  title: 'How to play',
  steps: [
    { title: 'Move', text: 'Drag anywhere on the screen, or use WASD or the arrow keys.' },
    { title: 'Your laptop shoots', text: 'It types code at the nearest teammate on its own.' },
    {
      title: 'Collect story points',
      text: 'Gold gems drop from closed tasks. Grab them to level up.',
    },
    {
      title: 'Pick an upgrade',
      text: 'Each level-up is a Sprint Retro: choose 1 of 3 improvements.',
    },
    {
      title: 'Clear 5 stages',
      text: 'Each stage is a new room and a new crowd, with a boss at the end. Close the boss to move on, and grab the chest it drops.',
    },
  ],
} as const;

/** Run screen copy: HUD labels, pause and loading. */
const run = {
  pause: 'Pause',
  paused: 'Paused',
  resume: 'Resume',
  quit: 'Quit to menu',
  loading: 'Setting up the office...',
  levelUp: 'LEVEL UP!',
  level: 'Level',
  tasksClosed: 'Tasks closed',
  timeLeft: 'Time until the boss',
  stage: 'Stage',
  bossIn: 'Boss in',
  bossHere: 'BOSS',
  stageCleared: 'Stage cleared!',
  stageCoffee: 'Coffee break: HP restored',
  storyPoints: 'Story points',
  errorTitle: 'The sprint hit a snag',
  backToMenu: 'Back to menu',
} as const;

/** Stage names, keyed by the `nameKey` of each stage in `game/content`. */
const stages = {
  backlog: 'Backlog Grooming',
  design: 'Design Review',
  qa: 'QA Cycle',
  sync: 'Stakeholder Sync',
  board: 'Board Meeting',
} as const;

/** Pickup toast copy. */
const loot = {
  coffee: 'Coffee! HP restored',
  magnet: 'Magnet! Everything flies to you',
  chest: 'Chest! Free upgrade',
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
  won: 'VICTORY!',
  lost: 'DEFEAT',
  wonLine: 'Every task closed. Somehow.',
  lostLine: 'The backlog wins this time.',
  survived: 'Time survived',
  stages: 'Stages cleared',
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
export const ui = { menu, settings, howTo, run, retro, results, errors, stages, loot } as const;

/** Teammate names and flavor lines, keyed by the `nameKey` of each enemy in `game/content`. */
export const teammates = {
  junior: {
    name: 'Junior Dev',
    lines: ['Can you review my PR?', 'Quick question...'],
  },
  pm: {
    name: 'Product Manager',
    lines: ['Can we add one tiny feature?', "What's the ETA?"],
  },
  sales: {
    name: 'Sales',
    lines: ['The client needs it today!', 'I already promised it'],
  },
  manager: {
    name: 'Manager',
    lines: ["Let's sync", 'Got a minute?'],
  },
} as const;

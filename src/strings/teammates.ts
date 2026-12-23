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
  designer: {
    name: 'Designer',
    lines: ['Just one small change', 'Can it pop more?'],
  },
  qa: {
    name: 'QA',
    lines: ['Found a bug', 'Steps to reproduce:'],
  },
  teamLead: {
    name: 'Team Lead',
    lines: ['Quick sync?', 'Who owns this?'],
  },
  designLead: {
    name: 'Design Lead',
    lines: ['Make it feel more premium', 'Can we try a new font?'],
  },
  qaLead: {
    name: 'QA Lead',
    lines: ['It works on my machine... not', 'Reopening 47 tickets'],
  },
  director: {
    name: 'Director',
    lines: ['Align with stakeholders', 'Where is the roadmap?'],
  },
  ceo: {
    name: 'The CEO',
    lines: ['ASAP!', "Why isn't it done?"],
  },
} as const;

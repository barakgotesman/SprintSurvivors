import type { Config } from 'tailwindcss';

/**
 * Design tokens from `docs/design.md` section 5. Tailwind v4 loads this file through the
 * `@config` directive in `src/index.css`, so tokens stay in one typed place.
 */
export default {
  theme: {
    extend: {
      colors: {
        // Navy glass panels: top highlight, body, and the deepest shade.
        'glass-top': '#2A3468',
        glass: '#151A40',
        'glass-deep': '#0B0E26',
        // Gold accents: level badge, ribbons, story points.
        'gold-light': '#FFE27A',
        gold: '#F2A91C',
        'gold-ink': '#5A3705',
        // Cyan is the player's colour; blue ends the XP gradient.
        player: '#38E1FF',
        xp: '#2A7CFF',
        ink: '#EEF1FF',
        muted: '#AEB8EE',
      },
      fontFamily: {
        display: ['"Lilita One"', '"Arial Rounded MT Bold"', 'sans-serif'],
        ui: ['Nunito', 'system-ui', 'sans-serif'],
        // Monospace is reserved for in-game code glyphs, never UI chrome.
        code: ['"JetBrains Mono"', 'monospace'],
      },
    },
  },
} satisfies Config;

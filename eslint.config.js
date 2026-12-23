import js from '@eslint/js';
import boundaries from 'eslint-plugin-boundaries';
import jsdoc from 'eslint-plugin-jsdoc';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/**
 * Layer map from CLAUDE.md section 4.1: each element type lists the element types it may import
 * (itself is always allowed). Anything not listed is a lint error, so the architecture is enforced
 * by tooling rather than by memory.
 */
const LAYERS = {
  lib: [],
  strings: [],
  assets: [],
  content: ['lib'],
  sim: ['lib', 'content'],
  meta: ['lib', 'content'],
  physics: ['lib', 'content', 'sim', 'assets'],
  rendering: ['lib', 'content', 'sim', 'assets'],
  audio: ['lib', 'content', 'sim', 'assets'],
  input: ['lib', 'content', 'sim'],
  engine: ['lib', 'content', 'sim', 'meta', 'physics', 'rendering', 'audio', 'input', 'assets'],
  bridge: ['lib', 'content', 'engine'],
  storage: ['lib', 'content', 'meta'],
  state: ['lib', 'content', 'meta', 'storage', 'strings'],
  components: ['lib', 'strings', 'assets'],
  features: ['lib', 'content', 'meta', 'bridge', 'state', 'components', 'strings', 'assets'],
  app: ['lib', 'features', 'components', 'state', 'storage', 'bridge', 'strings', 'assets'],
  dev: Object.keys({
    lib: 0,
    strings: 0,
    assets: 0,
    content: 0,
    sim: 0,
    meta: 0,
    physics: 0,
    rendering: 0,
    audio: 0,
    input: 0,
    engine: 0,
    bridge: 0,
    storage: 0,
    state: 0,
    components: 0,
    features: 0,
    app: 0,
  }),
};

/** Folder patterns that define each element type. */
const ELEMENTS = [
  { type: 'lib', pattern: 'src/lib' },
  { type: 'strings', pattern: 'src/strings' },
  { type: 'assets', pattern: 'src/assets' },
  { type: 'content', pattern: 'src/game/content' },
  { type: 'sim', pattern: 'src/game/sim' },
  { type: 'meta', pattern: 'src/game/meta' },
  { type: 'physics', pattern: 'src/game/physics' },
  { type: 'rendering', pattern: 'src/game/rendering' },
  { type: 'audio', pattern: 'src/audio' },
  { type: 'input', pattern: 'src/input' },
  { type: 'engine', pattern: 'src/game/engine' },
  { type: 'bridge', pattern: 'src/game/bridge' },
  { type: 'storage', pattern: 'src/storage' },
  { type: 'state', pattern: 'src/state' },
  { type: 'components', pattern: 'src/components' },
  { type: 'features', pattern: 'src/features' },
  { type: 'app', pattern: 'src/app' },
  { type: 'dev', pattern: 'src/dev' },
];

/** Builds one "disallow everything not on the allow list" policy per layer. */
const layerPolicies = Object.entries(LAYERS).map(([from, allowed]) => ({
  from: { element: { type: from } },
  disallow: {
    to: {
      element: { types: Object.keys(LAYERS).filter((t) => t !== from && !allowed.includes(t)) },
    },
  },
  message: `Layer "${from}" must not import layer "{{ to.element.types.[0] }}" (CLAUDE.md section 4.1).`,
}));

/** Another module's internals are off limits: import its `index.ts` public API instead. */
const DEEP_IMPORT_GROUPS = [
  '@/game/*/*',
  '@/features/*/*',
  '@/lib/*',
  '@/strings/*',
  '@/assets/*',
  '@/state/*',
  '@/storage/*',
  '@/audio/*',
  '@/input/*',
  '@/components/*',
  '@/app/*',
  '@/dev/*',
];

/**
 * Builds a `no-restricted-imports` config: always the public-API rule, plus any packages a layer
 * must never touch (keeps the pure layers free of React, Three.js and friends).
 *
 * @param {string[]} banned - Package names (and `pkg/*` globs) forbidden in this layer.
 * @returns {import('eslint').Linter.RulesRecord['no-restricted-imports']} The rule setting.
 */
function restrictImports(banned = []) {
  const patterns = [
    {
      group: DEEP_IMPORT_GROUPS,
      message: 'Import another module through its index.ts public API, not its internals.',
    },
  ];
  const paths = banned.map((name) => ({
    name,
    message: `"${name}" is not allowed in this layer.`,
  }));
  const globs = banned.filter((name) => name.endsWith('/*'));
  if (globs.length > 0) {
    patterns.push({ group: globs, message: 'This package family is not allowed in this layer.' });
  }
  return ['error', { paths, patterns }];
}

const PURE_LAYER_BANS = [
  'react',
  'react-dom',
  'three',
  'three/*',
  'zustand',
  'howler',
  '@dimforge/*',
];
const NO_UI_BANS = ['react', 'react-dom', 'zustand'];

export default tseslint.config(
  {
    ignores: [
      'dist',
      'node_modules',
      'coverage',
      'test-results',
      'playwright-report',
      'prototypes',
      '.impeccable',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  ...tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      // App code and tool configs live in separate tsconfigs, so list both explicitly.
      parserOptions: {
        project: ['./tsconfig.json', './tsconfig.node.json'],
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  // Plain JS files (this config, scripts) cannot be type-checked.
  { files: ['**/*.{js,mjs,cjs}'], ...tseslint.configs.disableTypeChecked },
  { files: ['**/*.{js,mjs,cjs}'], languageOptions: { globals: globals.node } },

  // ---- Documentation: every function carries JSDoc ----
  {
    files: [
      'src/**/*.{ts,tsx}',
      'scripts/**/*.{js,mjs,ts}',
      'vite.config.ts',
      'tailwind.config.ts',
    ],
    plugins: { jsdoc },
    rules: {
      'jsdoc/require-jsdoc': [
        'error',
        {
          publicOnly: false,
          require: {
            FunctionDeclaration: true,
            MethodDefinition: true,
            ClassDeclaration: true,
            ArrowFunctionExpression: false,
            FunctionExpression: false,
          },
          // Named functions assigned to variables or properties count too; inline callbacks
          // such as `list.map((x) => x.id)` stay exempt so the rule remains signal, not noise.
          contexts: [
            'VariableDeclarator > ArrowFunctionExpression',
            'VariableDeclarator > FunctionExpression',
            'PropertyDefinition > ArrowFunctionExpression',
            'TSInterfaceDeclaration',
            'TSTypeAliasDeclaration',
          ],
        },
      ],
      'jsdoc/require-description': 'error',
      'jsdoc/require-param': 'error',
      'jsdoc/require-param-description': 'error',
      'jsdoc/require-returns': 'error',
      'jsdoc/require-returns-description': 'error',
      'jsdoc/check-param-names': 'error',
      'jsdoc/check-tag-names': 'error',
    },
  },

  // ---- Code size and shape ----
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'max-lines': ['error', { max: 300, skipBlankLines: true, skipComments: true }],
      'max-lines-per-function': ['error', { max: 60, skipBlankLines: true, skipComments: true }],
      complexity: ['error', 12],
    },
  },
  { files: ['**/*.test.{ts,tsx}'], rules: { 'max-lines-per-function': 'off' } },

  // ---- React ----
  {
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: { globals: globals.browser },
    ...reactHooks.configs.flat.recommended,
  },

  // ---- Architecture: layers and public APIs ----
  {
    files: ['src/**/*.{ts,tsx}'],
    plugins: { boundaries },
    settings: {
      'boundaries/elements': ELEMENTS,
      // Without a TypeScript-aware resolver the plugin cannot follow `@/` aliases or `.ts` files,
      // and layer violations would pass silently.
      'import/resolver': { typescript: { project: './tsconfig.json' } },
    },
    rules: {
      'boundaries/dependencies': ['error', { default: 'allow', policies: layerPolicies }],
      'no-restricted-imports': restrictImports(),
    },
  },
  {
    files: ['src/game/{sim,meta,content}/**', 'src/lib/**', 'src/strings/**'],
    rules: { 'no-restricted-imports': restrictImports(PURE_LAYER_BANS) },
  },
  {
    files: ['src/game/{engine,rendering,physics}/**', 'src/input/**', 'src/audio/**'],
    rules: { 'no-restricted-imports': restrictImports(NO_UI_BANS) },
  },

  // ---- Determinism: the sim and meta rules never read the clock or Math.random ----
  {
    files: ['src/game/{sim,meta}/**'],
    rules: {
      'no-restricted-globals': [
        'error',
        { name: 'Date', message: 'Use the sim tick counter; the sim must be deterministic.' },
        {
          name: 'performance',
          message: 'Use the sim tick counter; the sim must be deterministic.',
        },
        { name: 'setTimeout', message: 'Schedule by sim ticks, not wall-clock timers.' },
        { name: 'setInterval', message: 'Schedule by sim ticks, not wall-clock timers.' },
        { name: 'requestAnimationFrame', message: 'The sim does not know about rendering.' },
      ],
      'no-restricted-properties': [
        'error',
        { object: 'Math', property: 'random', message: 'Use the seeded RNG from @/lib.' },
      ],
      // Tunables belong in content/balance.ts; the sim reads them by name.
      '@typescript-eslint/no-magic-numbers': [
        'error',
        {
          ignore: [0, 1, -1, 2],
          ignoreArrayIndexes: true,
          ignoreEnums: true,
          ignoreNumericLiteralTypes: true,
          ignoreReadonlyClassProperties: true,
          ignoreTypeIndexes: true,
        },
      ],
    },
  },

  // Tests and scripted scenarios are data and measurement code, not game rules: literals are fine
  // and tests may time themselves.
  {
    files: ['src/game/sim/scenarios.ts', 'src/**/*.test.{ts,tsx}', 'src/**/*.bench.ts'],
    rules: {
      '@typescript-eslint/no-magic-numbers': 'off',
      'no-restricted-globals': 'off',
      'no-restricted-properties': 'off',
    },
  },

  // Project config files may default-export and use Node APIs.
  {
    files: ['*.config.{ts,js}'],
    rules: { 'max-lines-per-function': 'off' },
  },
);

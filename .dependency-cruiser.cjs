/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'no-circular',
      severity: 'error',
      comment: 'Cycles make load order fragile and hide layering mistakes.',
      from: {},
      to: { circular: true },
    },
    {
      name: 'no-orphans',
      severity: 'error',
      comment: 'A file nothing imports is dead code or a missing import.',
      from: {
        orphan: true,
        pathNot: [
          '^src/main\\.tsx$',
          '\\.d\\.ts$',
          '\\.test\\.tsx?$',
          '(^|/)\\.[^/]+\\.(js|cjs|mjs|ts|json)$',
        ],
      },
      to: {},
    },
    {
      name: 'not-to-test',
      severity: 'error',
      comment: 'Production code must not import test files.',
      from: { pathNot: '\\.test\\.tsx?$' },
      to: { path: '\\.test\\.tsx?$' },
    },
    {
      name: 'not-to-dev-dependency',
      severity: 'error',
      comment: 'Shipped code may only import packages listed in "dependencies".',
      from: { path: '^src', pathNot: '\\.test\\.tsx?$' },
      to: { dependencyTypes: ['npm-dev'] },
    },
    {
      name: 'no-dev-tools-in-production',
      severity: 'error',
      comment: 'src/dev is loaded only behind import.meta.env.DEV, through a dynamic import.',
      from: { path: '^src', pathNot: ['^src/dev/', '^src/main\\.tsx$'] },
      to: { path: '^src/dev/', dependencyTypes: ['local'], dynamic: false },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.json' },
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'require', 'node', 'default', 'types'],
    },
  },
};

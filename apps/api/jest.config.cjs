module.exports = {
  rootDir: ".",
  testEnvironment: "node",
  roots: ["<rootDir>/test"],
  moduleFileExtensions: ["js", "json", "ts"],
  // Nest 12 packages ship ESM-only builds, so Jest must transform them (and
  // our ESM workspace sources) to CommonJS. The ignore pattern is written
  // for pnpm's layout: a path is ignored unless its final node_modules
  // segment belongs to an allowlisted package.
  transform: {
    "^.+\\.(ts|js)$": [
      "@swc/jest",
      {
        swcrc: false,
        jsc: {
          parser: {
            syntax: "typescript",
            decorators: true,
            dynamicImport: true,
          },
          transform: {
            legacyDecorator: true,
            decoratorMetadata: true,
          },
          target: "es2022",
          keepClassNames: true,
        },
        module: {
          type: "commonjs",
          strictMode: true,
        },
        sourceMaps: true,
      },
    ],
  },
  transformIgnorePatterns: [
    "/node_modules/(?!\\.pnpm/|@nestjs/|@marketwaka/|helmet/)[^/]+/",
    "/node_modules/\\.pnpm/(?!@nestjs\\+|@marketwaka\\+|helmet@)[^/]+/node_modules/",
  ],
  moduleNameMapper: {
    "^@marketwaka/shared$": "<rootDir>/../../packages/shared/src/index.ts",
    "^@marketwaka/db$": "<rootDir>/../../packages/db/src/index.ts",
    "^(\\.{1,2}/.+)\\.js$": "$1",
  },
  testMatch: ["<rootDir>/test/**/*.spec.ts"],
  testTimeout: 60_000,
  clearMocks: true,
  coverageProvider: "v8",
  collectCoverageFrom: ["src/**/*.ts", "!src/main.ts", "!src/**/*.module.ts", "!src/**/*.d.ts"],
  coverageThreshold: {
    global: {
      lines: 80,
    },
  },
};

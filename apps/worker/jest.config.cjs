module.exports = {
  rootDir: ".",
  testEnvironment: "node",
  roots: ["<rootDir>/test"],
  moduleFileExtensions: ["js", "json", "ts"],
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
  moduleNameMapper: {
    "^@marketwaka/shared$": "<rootDir>/../../packages/shared/src/index.ts",
    "^(\\.{1,2}/.+)\\.js$": "$1",
  },
  testMatch: ["<rootDir>/test/**/*.spec.ts"],
  clearMocks: true,
};

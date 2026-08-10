import type { Config } from "jest";

const config: Config = {
  preset: "ts-jest",
  testEnvironment: "node",
  roots: ["<rootDir>/tests"],
  testMatch: ["**/*.test.ts", "**/*.spec.ts"],
  setupFiles: ["<rootDir>/tests/setup/environment.ts"],
  setupFilesAfterEnv: ["<rootDir>/tests/setup/setup.ts"],
  globalTeardown: "<rootDir>/tests/setup/teardown.ts",
  clearMocks: true,
  restoreMocks: true,
  resetMocks: false,
  testTimeout: 30000,
  verbose: true,
  detectOpenHandles: true,
  maxWorkers: "50%",
  collectCoverageFrom: [
    "src/**/*.ts",
    "!src/server.ts",
    "!src/**/*.d.ts",
  ],
  coverageDirectory: "coverage",
  coverageReporters: ["text", "lcov", "html", "json-summary"],
  coveragePathIgnorePatterns: ["/node_modules/", "/lib/"],
  moduleFileExtensions: ["ts", "js", "json"],
  transform: {
    "^.+\\.ts$": [
      "ts-jest",
      {
        tsconfig: "tsconfig.test.json",
      },
    ],
  },
};

export default config;

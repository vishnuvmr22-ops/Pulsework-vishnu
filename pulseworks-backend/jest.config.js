/** @type {import('jest').Config} */
export default {
  testEnvironment: "node",
  testMatch: ["**/tests/integration/**/*.test.js"],
  setupFiles: ["./tests/setup/jest.env.js"],
  testTimeout: 30000,
  collectCoverageFrom: [
    "src/controllers/**/*.js",
    "src/middleware/**/*.js",
  ],
  coveragePathIgnorePatterns: ["/node_modules/"],
  coverageThreshold: {
    global: {
      lines: 70,
      functions: 70,
      statements: 70,
    },
  },
}

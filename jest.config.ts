import type { Config } from "jest";
import nextJest from "next/jest.js";

const config: Config = {
  testEnvironment: "jsdom",
  setupFilesAfterEnv: ["@testing-library/jest-dom"],
  testPathIgnorePatterns: ["<rootDir>/tests/e2e/"],
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/$1",
  },
};

// These packages ship as ES modules only, which Jest cannot load without converting them.
const esmPackages = "superjson|copy-anything|is-what";

export default async () => ({
  ...(await nextJest({ dir: "./" })(config)()),
  transformIgnorePatterns: [`/node_modules/(?!(${esmPackages})/)`],
});

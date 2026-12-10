import { defineConfig } from "@playwright/test";

// Every browser test runs at phone width and at desktop width (DECISIONS.md T12).
// TEST_PORT lets two copies of the project test at once without one reusing the other's server.
const PORT = Number(process.env.TEST_PORT) || 3000;

export default defineConfig({
  testDir: "tests/browser",
  fullyParallel: true,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "off",
  },
  webServer: {
    command: `PORT=${PORT} npm start`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: true,
  },
  projects: [
    {
      name: "phone",
      use: { viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true },
    },
    {
      name: "desktop",
      use: { viewport: { width: 1280, height: 800 } },
    },
  ],
});

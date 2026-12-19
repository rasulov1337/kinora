import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:4173/kinora/";
export default defineConfig({
  testDir: "./e2e",
  forbidOnly: Boolean(process.env.CI),
  use: {
    baseURL,
    channel: process.env.PLAYWRIGHT_CHANNEL,
    reducedMotion: "reduce",
  },
  projects: [
    { name: "desktop", use: { viewport: { width: 1340, height: 880 } } },
    {
      name: "phone",
      use: {
        viewport: { width: 390, height: 812 },
        hasTouch: true,
        isMobile: true,
      },
    },
  ],
  webServer: {
    command:
      "npm exec -- vite preview --host 127.0.0.1 --port 4173 --strictPort --base /kinora/",
    url: baseURL,
  },
});

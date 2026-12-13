import {defineConfig} from '@playwright/test';

const executablePath = process.env.TMAIL_CHROMIUM_EXECUTABLE;
const baseURL = (process.env.TMAIL_BASE_URL || 'http://127.0.0.1:4173').replace(/\/$/, '') + '/';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : 3,
  timeout: 30_000,
  expect: {timeout: 7_000},
  reporter: [['list'], ['html', {open: 'never'}]],
  use: {
    baseURL,
    browserName: 'chromium',
    locale: 'en-US',
    timezoneId: 'Asia/Kolkata',
    colorScheme: 'light',
    reducedMotion: 'reduce',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    launchOptions: executablePath ? {executablePath} : {},
  },
  projects: [
    {name: 'desktop', use: {viewport: {width: 1280, height: 900}}},
    {name: 'mobile', use: {viewport: {width: 375, height: 812}, isMobile: true, hasTouch: true, deviceScaleFactor: 1}},
  ],
  webServer: process.env.TMAIL_BASE_URL ? undefined : {
    command: 'npm start',
    url: baseURL,
    reuseExistingServer: false,
    timeout: 15_000,
  },
});

import { defineConfig } from '@playwright/test';
export default defineConfig({
  use: { baseURL: process.env.BASE_URL },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
});

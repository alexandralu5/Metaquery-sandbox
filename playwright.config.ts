import { defineConfig } from '@playwright/test';

const yadro = process.env.TEST_YADRO === 'true';

export default defineConfig({
  testDir: './e2e',
  testMatch: yadro ? '*yadro.spec.ts' : ['editor.spec.ts', 'library.spec.ts'],
  use: {
    baseURL: yadro ? 'http://127.0.0.1:8081' : 'http://127.0.0.1:5187',
    channel: process.platform === 'win32' ? 'chrome' : undefined,
  },
  webServer: yadro
    ? undefined
    : {
        command: 'npm run dev -- --host 127.0.0.1 --port 5187 --strictPort',
        url: 'http://127.0.0.1:5187/health',
        env: { VITE_USE_MOCKS: 'true' },
      },
});

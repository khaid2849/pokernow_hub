import { defineConfig } from '@playwright/test';

export default defineConfig({ testDir: 'test/e2e', fullyParallel: true, workers: 2, timeout: 30_000 });

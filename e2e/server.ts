import type { FullConfig } from '@playwright/test';
import { createServer } from 'vite';

export default async function startServer(config: FullConfig) {
  const { hostname, port } = new URL(config.projects[0].use.baseURL!);
  // Running Vite in the test runner avoids a detached server after Windows teardown.
  const vite = await createServer({ mode: 'e2e', server: { host: hostname, port: Number(port), strictPort: true } });
  try {
    await vite.listen();
  } catch (error) {
    await vite.close();
    throw error;
  }
  return () => vite.close();
}

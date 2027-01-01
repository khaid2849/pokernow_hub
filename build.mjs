import { build } from 'esbuild';
import { cp, rm } from 'node:fs/promises';

await rm('dist', { recursive: true, force: true });
await build({
  entryPoints: ['src/content.ts', 'src/background.ts', 'src/sidepanel.ts'],
  outdir: 'dist',
  bundle: true,
  format: 'iife',
  target: 'chrome120',
});
await cp('static', 'dist', { recursive: true });
await cp('manifest.json', 'dist/manifest.json');

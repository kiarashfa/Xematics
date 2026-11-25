// The packages whose code or fonts ship in the website or in diagrams, and where they live on disk.
// Shared by the site (which publishes third-party-notices.txt) and by scripts/notices.ts (which keeps
// the license texts in THIRD_PARTY.md up to date), so both always cover the same packages.

import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

/** Packages whose code or fonts ship in the website or in diagrams. */
export const SHIPPED = [
  '@fontsource/inter',
  '@fontsource/vazirmatn',
  '@fontsource/noto-sans-hebrew',
  '@fontsource/noto-sans-sc',
  '@fontsource/noto-sans-jp',
  '@fontsource/noto-sans-kr',
  '@fontsource-variable/archivo',
  '@fontsource/ibm-plex-mono',
  '@fontsource/eb-garamond',
  '@mathjax/src',
  'bidi-js',
  'harfbuzzjs',
  'valibot',
  'yaml',
  'svelte',
  'astro',
  '@astrojs/svelte',
  'tailwindcss',
] as const;

const ROOT = new URL('../../../', import.meta.url);
const requires = ['package.json', 'apps/web/package.json', 'packages/core/package.json'].map((p) =>
  createRequire(new URL(p, ROOT)),
);

/** A package's folder, also for packages whose exports hide package.json. */
export function packageDir(name: string): string {
  for (const require of requires) {
    for (const entry of [`${name}/package.json`, name]) {
      try {
        let dir = dirname(require.resolve(entry));
        while (dir !== dirname(dir)) {
          const manifest = join(dir, 'package.json');
          if (existsSync(manifest) && JSON.parse(readFileSync(manifest, 'utf8')).name === name) {
            return dir;
          }
          dir = dirname(dir);
        }
      } catch {
        // Try the next resolution base.
      }
    }
  }
  throw new Error(`Third-party notices: cannot find the package ${name}.`);
}

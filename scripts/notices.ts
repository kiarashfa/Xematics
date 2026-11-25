// Keeps the "License texts" section of THIRD_PARTY.md in step with the installed packages.
//   node scripts/notices.ts --check    fails when the committed file is out of date
//   node scripts/notices.ts --update   rewrites the section from each shipped package's own license file
// The tables and notes above the section are written by hand and are never touched. The same texts are
// published with the site as third-party-notices.txt (see apps/web/src/notices.ts).

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SHIPPED, packageDir } from '../apps/web/src/shipped.ts';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const FILE = join(ROOT, 'THIRD_PARTY.md');
const HEADING = '## License texts';
const norm = (s: string) => s.replace(/\r\n/g, '\n');

const LICENSE_NAMES: Record<string, string> = {
  MIT: 'MIT License',
  ISC: 'ISC License',
  'OFL-1.1': 'SIL Open Font License 1.1',
  'Apache-2.0': 'Apache License 2.0',
  'MPL-2.0': 'Mozilla Public License 2.0',
  'BSD-3-Clause': 'BSD 3-Clause License',
};

interface Entry {
  name: string;
  license: string;
  text: string;
}

/** The first copyright holder named in a license text, without years or "All rights reserved". */
function copyrightHolder(text: string): string {
  // A real notice reads "Copyright (c) ..." or "Copyright 2020 ...", not the word in license boilerplate.
  const line = text.split('\n').find((l) => /copyright\s*(\(c\)|©|\d{4})/i.test(l));
  // Some font licenses only start with the holder's name ("Google Inc.").
  const first = text.split('\n')[0]?.trim() ?? '';
  if (!line) return first.length <= 60 && !/license|permission/i.test(first) ? first : '';
  const holder = (
    line
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/^.*?copyright\s*/i, '')
      .replace(/^(\(c\)|©)\s*/i, '')
      .replace(/^[\d\s,\-–]+(present,?)?\s*/i, '')
      .replace(/^by\s+/i, '')
      .split(/\s*all rights reserved/i)[0]!
      .split(/\s\(|;/)[0] ?? ''
  )
    .replace(/(?<!\b(?:Inc|Corp|Co|al))\.\s*$/, '')
    .trim();
  return holder.length > 60 ? `${holder.slice(0, 57).trim()}...` : holder;
}

function collect(): Entry[] {
  const entries: Entry[] = [];
  for (const name of SHIPPED) {
    const dir = packageDir(name);
    const file = readdirSync(dir).find((f) => /^licen[cs]e(\.(md|txt))?$/i.test(f));
    if (!file) throw new Error(`Third-party notices: ${name} has no license file.`);
    const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')) as {
      license?: string | { type?: string };
    };
    const license =
      typeof pkg.license === 'string' ? pkg.license : (pkg.license?.type ?? 'Unknown');
    entries.push({ name, license, text: norm(readFileSync(join(dir, file), 'utf8')).trim() });
  }
  // Latin Modern ships inside the core package rather than from npm.
  const latin = join(ROOT, 'packages', 'core', 'files', 'LATIN-MODERN-LICENSE.txt');
  entries.push({
    name: 'Latin Modern fonts',
    license: 'GUST Font License',
    text: norm(readFileSync(latin, 'utf8')).trim(),
  });
  return entries;
}

/** One collapsed block per distinct license text; the title is the license name, plus the first holder when several share a name. */
function renderTexts(): string {
  const groups = new Map<string, { license: string; names: string[] }>();
  for (const e of collect()) {
    const g = groups.get(e.text) ?? { license: e.license, names: [] };
    g.names.push(e.name);
    groups.set(e.text, g);
  }
  const nameOf = (license: string) => LICENSE_NAMES[license] ?? license;
  const sameName = new Map<string, number>();
  for (const g of groups.values())
    sameName.set(nameOf(g.license), (sameName.get(nameOf(g.license)) ?? 0) + 1);
  const blocks = [...groups].map(([text, g]) => {
    const name = nameOf(g.license);
    const title =
      (sameName.get(name) ?? 0) < 2 ? name : `${name}: ${copyrightHolder(text) || g.names[0]}`;
    // Three backticks, as Prettier writes them, unless the text itself contains a fence.
    const fence = text.includes('```') ? '````' : '```';
    return [
      '<details>',
      `<summary>${title}</summary>`,
      '',
      `${fence}text`,
      text,
      fence,
      '',
      '</details>',
    ].join('\n');
  });
  return [
    HEADING,
    '',
    'The same texts are published with the site as [third-party-notices.txt](https://kiarashfa.github.io/Xematics/third-party-notices.txt). This section is generated from the license file of each shipped package: run `pnpm notices:update` after a dependency changes.',
    '',
    blocks.join('\n\n'),
    '',
  ].join('\n');
}

const current = norm(readFileSync(FILE, 'utf8'));
const head = current.split(new RegExp(`^${HEADING}\\s*$`, 'm'))[0]!.trimEnd();
const expected = `${head}\n\n${renderTexts()}`;

if (process.argv.includes('--update')) {
  writeFileSync(FILE, expected);
  console.log('THIRD_PARTY.md updated.');
} else if (current !== expected) {
  console.error('THIRD_PARTY.md is out of date. Run `pnpm notices:update`.');
  process.exit(1);
} else {
  console.log('THIRD_PARTY.md is up to date.');
}

// Credits come from THIRD_PARTY.md (component tables and short notes). The complete license texts
// are read from each shipped package's own license file at build time and published with the
// site as third-party-notices.txt, so they always match the installed versions.

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import notices from '../../../THIRD_PARTY.md?raw';
import latinModernLicense from '../../../packages/core/files/LATIN-MODERN-LICENSE.txt?raw';
import { SHIPPED, packageDir } from './shipped.ts';

export interface CreditTable {
  readonly title: string;
  readonly head: readonly string[];
  readonly rows: readonly (readonly Cell[])[];
}

export interface Cell {
  readonly text: string;
  /** Set when the cell is a Markdown autolink like <https://example.com>. */
  readonly href?: string;
}

/** Every table under a level-two heading. */
export function creditTables(): CreditTable[] {
  const tables: CreditTable[] = [];
  let title = '';
  let lines: string[] = [];
  const flush = () => {
    if (lines.length >= 3) {
      const [head, , ...body] = lines.map(splitRow);
      tables.push({ title, head: head!.map((c) => c.text), rows: body });
    }
    lines = [];
  };
  for (const line of notices.split(/\r?\n/)) {
    if (line.startsWith('## ')) {
      flush();
      title = line.slice(3).trim();
    } else if (line.startsWith('|')) lines.push(line);
    else flush();
  }
  flush();
  return tables;
}

/** The prose paragraphs under a level-two heading, with Markdown links and code marks reduced to text. */
export function sectionNotes(title: string): string[] {
  const section =
    notices
      .split(/^## /m)
      .find((s) => s.startsWith(`${title}\n`) || s.startsWith(`${title}\r\n`)) ?? '';
  return section
    .split(/\r?\n\s*\r?\n/)
    .slice(1)
    .map((p) =>
      p
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .replace(/`([^`]+)`/g, '$1')
        .trim(),
    )
    .filter((p) => p && !p.startsWith('|'));
}

function splitRow(line: string): Cell[] {
  return line
    .slice(1, -1)
    .split('|')
    .map((raw) => {
      const text = raw.trim();
      const auto = /^<(https?:\/\/[^>]+)>$/.exec(text)?.[1];
      if (auto) return { text: auto.replace(/^https?:\/\//, ''), href: auto };
      const md = /^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/.exec(text);
      return md ? { text: md[1]!, href: md[2]! } : { text };
    });
}

/** THIRD_PARTY.md (without its own License texts pointer) followed by every shipped package's license file, verbatim. */
export function fullNotices(): string {
  const head = notices.split(/^## License texts\s*$/m)[0]!.trimEnd();
  const parts = [head, '', '# License texts', ''];
  for (const name of SHIPPED) {
    const dir = packageDir(name);
    const file = readdirSync(dir).find((f) => /^licen[cs]e(\.(md|txt))?$/i.test(f));
    if (!file) throw new Error(`Third-party notices: ${name} has no license file.`);
    const { version } = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')) as {
      version: string;
    };
    const note = name === '@mathjax/src' ? ' (also covers @mathjax/mathjax-newcm-font)' : '';
    parts.push(
      `## ${name} ${version}${note}`,
      '',
      readFileSync(join(dir, file), 'utf8').trim(),
      '',
    );
  }
  // Latin Modern ships inside the core package rather than from npm.
  parts.push('## Latin Modern fonts 2.005', '', latinModernLicense.trim(), '');
  return `${parts.join('\n')}\n`;
}

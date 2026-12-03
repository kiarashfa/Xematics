// What this app saves to the cloud and how a cloud copy is merged in: the workspace
// (user/store.ts). Loaded on demand with the cloud code.

import { parseWorkspace, serializeWorkspace } from '@xematics/core';
import { browserStore, describeMerge } from '../../user/store.ts';
import { CloudError } from './errors.ts';
import type { CloudAdapter } from './types.ts';

/** The summary is the text for the visitor: "2 new diagrams and 1 updated". */
export const adapter: CloudAdapter<string> = {
  async exportText() {
    const current = await browserStore.load();
    return current ? serializeWorkspace(current) : null;
  },
  async importText(text) {
    const parsed = parseWorkspace(text);
    if (!parsed.ok) throw new CloudError('unreadable', { params: { reason: parsed.error } });
    const before = await browserStore.load();
    const imported = describeMerge(before, await browserStore.save(parsed.workspace));
    return { imported: imported || null };
  },
};

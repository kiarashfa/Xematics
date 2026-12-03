// Cloud save settings of this app. The cloud code itself is shared (types.ts, engine.ts, ...).
// Keep this file small: pages that only show the dot import it. Never rename the file or the
// keys: visitors who connected a cloud already have saves and settings under these names.

import type { CloudConfig } from './types.ts';

export const cloudConfig: CloudConfig = {
  fileName: 'xematics-save.json',
  keys: { cloud: 'xm-cloud', changed: 'xm-changed', pkce: 'xm-dropbox-pkce' },
  events: { cloud: 'xm:cloud', changed: 'xm:changed' },
  googleClientId: import.meta.env.PUBLIC_GOOGLE_CLIENT_ID ?? '',
  dropboxAppKey: import.meta.env.PUBLIC_DROPBOX_APP_KEY ?? '',
  redirectUri: () => new URL(`${import.meta.env.BASE_URL}user/`, location.origin).href,
};

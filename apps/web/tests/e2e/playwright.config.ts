import site from './site.config.ts';
import { defineE2E } from './standards/config.ts';

// Desktop and phone (Pixel 7) Chrome. Most specs act as a returning visitor who already answered
// the consent question (the shared default); consent.spec.ts starts fresh to test the bar itself.
export default defineE2E(site, { mobile: true });

import type { BrandConfig } from './brand.ts';

/**
 * Social card of Xematics: the one image used for link previews and for the GitHub social preview.
 * Edit the values below and run `npm run brand`; the layout itself is in brand.ts.
 * Paths are relative to the folder that holds `public/`.
 */
export default {
  name: 'Xematics',
  // The wordmark as HTML. The families are the ones listed in `fonts`; an accent letter is a coloured span.
  wordmark: `<span style="font-family:Archivo;font-weight:700;letter-spacing:-.02em"><span style="color:#5b9bd5">X</span>ematics</span>`,
  wordmarkSize: 140,
  // One short creative line, specific to this project.
  line: 'Publication-ready network diagrams.',
  background: '#141210',
  // Accent: rules, diamonds, first glow and most lights. Secondary: second glow and some lights.
  primary: '#5b9bd5',
  secondary: '#c9b27a',
  // The icon tile shown on the card.
  icon: 'public/favicon.svg',
  iconBackground: '#f6f2ea',
  iconPadding: 0.18,
  bodyFont: 'Archivo',
  fonts: [
    { family: 'Archivo', file: 'scripts/brand/fonts/archivo-700-normal.woff', weight: 700 },
    { family: 'Archivo', file: 'scripts/brand/fonts/archivo-400-normal.woff', weight: 400 },
  ],
  output: 'public/og-image.jpg',
} satisfies BrandConfig;

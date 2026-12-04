import { SITE } from '../../src/site.config.ts';
import { defineSite } from './standards/site.ts';

export default defineSite({
  name: 'Xematics',
  dir: 'dist',
  base: SITE.basePath,
});

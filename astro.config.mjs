// @ts-check
import { defineConfig } from 'astro/config';

// https://astro.build/config
export default defineConfig({
  site: 'https://sgurgul.dev',
  redirects: {
    '/projects/high-tps-generator': '/projects/shared-liquidity-zk-rollups',
    // "Blog" became "Writing".
    '/blog': '/writing',
  },
  // Fetch a page when its link is hovered, so menu and project clicks open instantly.
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  // Put the CSS inside every page. A page cached from an older deploy then never points
  // at a stylesheet that the next deploy removed (which shows the site unstyled).
  build: { inlineStylesheets: 'always' },
  // Several sizes of every picture in a write-up, so a phone doesn't download the 6,500 px original.
  image: { layout: 'constrained' },
});

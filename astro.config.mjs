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
});

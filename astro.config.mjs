import { defineConfig } from 'astro/config';
import rutasVivas from './integrations/rutas-vivas.mjs';

export default defineConfig({
  site: 'https://sinagua.example',
  output: 'static',
  integrations: [rutasVivas()],
  trailingSlash: 'ignore',
  build: { inlineStylesheets: 'never' },
  // Sin scripts en línea: así la política de seguridad (public/_headers) puede prohibirlos.
  vite: { build: { assetsInlineLimit: 0 } },
});

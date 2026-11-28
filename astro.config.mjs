import { defineConfig } from 'astro/config';
import { loadEnv } from 'vite';
import cloudflare from '@astrojs/cloudflare';
import respaldo from './integrations/respaldo.mjs';

// Dirección del servidor de SINAGUA: variable de compilación en Cloudflare, o .env en la computadora.
const modo = process.argv.includes('dev') ? 'development' : 'production';
const api = (process.env.SINAGUA_API_URL ?? loadEnv(modo, process.cwd(), '').SINAGUA_API_URL ?? '').trim().replace(/\/$/, '');

export default defineConfig({
  site: 'https://sinagua-web.sinagua-pozo.workers.dev',
  // Las páginas legales son fijas; inicio, comunidad, buscador y fotos se arman en cada visita.
  output: 'static',
  adapter: cloudflare({ imageService: 'passthrough' }),
  // Sin sesiones ni cuentas: la página solo informa.
  session: false,
  integrations: [respaldo({ api })],
  trailingSlash: 'ignore',
  build: { inlineStylesheets: 'never' },
  vite: {
    // Sin scripts en línea: así la política de seguridad puede prohibirlos.
    build: { assetsInlineLimit: 0 },
    define: { __SINAGUA_API__: JSON.stringify(api) },
  },
});

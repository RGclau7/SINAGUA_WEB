// Solo con "npm run dev": cuando un comité publica (o deja de publicar) su comunidad desde el
// escritorio, Astro no se entera y la página /comunidad/<nombre> responde "No encontramos esta
// página" hasta reiniciar. Esta integración revisa la lista pública de la API (como mucho cada
// 5 segundos, al pedir una página) y, si cambió, actualiza src/data/rutas-dev.json; la página de
// comunidad lo importa, así que Astro vuelve a calcular sus rutas al momento.
// Al construir el sitio (npm run build) no hace nada.
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { loadEnv } from 'vite';

export default function rutasVivas() {
  return {
    name: 'sinagua-rutas-vivas',
    hooks: {
      'astro:server:setup': ({ server, logger }) => {
        const env = loadEnv('development', process.cwd(), '');
        const api = (env.SINAGUA_API_URL || '').replace(/\/$/, '');
        if (!api) return; // con datos de ejemplo no hay nada que vigilar
        const archivo = fileURLToPath(new URL('../src/data/rutas-dev.json', import.meta.url));
        let ultima = 0;
        let conocidas = null;

        server.middlewares.use(async (req, _res, next) => {
          const ruta = (req.url || '').split('?')[0];
          const esPagina = req.method === 'GET' && (ruta === '/' || ruta.startsWith('/comunidad/'));
          if (!esPagina || Date.now() - ultima < 5000) return next();
          ultima = Date.now();
          try {
            const r = await fetch(`${api}/api/v1/publico/comunidades`, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(4000) });
            if (!r.ok) return next();
            const slugs = (await r.json()).data.comunidades.map((c) => c.slug).sort();
            if (conocidas === null) {
              try { conocidas = JSON.parse(await readFile(archivo, 'utf8')).slugs ?? []; } catch { conocidas = []; }
            }
            if (slugs.join(',') !== conocidas.join(',')) {
              conocidas = slugs;
              await writeFile(archivo, JSON.stringify({ slugs }, null, 2) + '\n');
              logger.info(`Comunidades publicadas: ${slugs.join(', ') || 'ninguna'}`);
              await new Promise((ok) => setTimeout(ok, 700)); // deja que Astro recalcule las rutas
            }
          } catch {
            // Sin servidor: se sigue con lo que ya había.
          }
          next();
        });
      },
    },
  };
}

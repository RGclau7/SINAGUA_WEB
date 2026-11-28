// Al construir el sitio guarda una copia de la lista pública de comunidades en
// src/data/respaldo.json (no se sube a git). La página la usa solo si, en una visita, el servidor
// de SINAGUA está dormido y todavía no hay una copia más nueva en memoria.
// Si el servidor no contesta al construir, se publica igual (sin respaldo) y se avisa.
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

export default function respaldo({ api }) {
  return {
    name: 'sinagua-respaldo',
    hooks: {
      'astro:config:setup': async ({ command, logger }) => {
        if (command !== 'build' || !api) return;
        const archivo = fileURLToPath(new URL('../src/data/respaldo.json', import.meta.url));
        try {
          // Hasta 2 minutos: el servidor gratis de Render tarda cerca de uno en despertar.
          const r = await fetch(`${api}/api/v1/publico/comunidades`, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(120_000) });
          if (!r.ok) throw new Error(`respondió ${r.status}`);
          const json = await r.json();
          await mkdir(fileURLToPath(new URL('../src/data/', import.meta.url)), { recursive: true });
          await writeFile(archivo, JSON.stringify(json) + '\n');
          logger.info(`Respaldo guardado: ${json.data.comunidades.length} comunidad(es).`);
        } catch (e) {
          logger.warn(`No se pudo guardar el respaldo (${e instanceof Error ? e.message : e}). El sitio funciona igual con los datos en vivo.`);
        }
      },
    },
  };
}

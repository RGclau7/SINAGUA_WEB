// Fotos de portada de los comités. Al construir el sitio se bajan del servidor y quedan como
// archivos propios del sitio, así la página no depende de que el servidor esté despierto.
import type { APIRoute } from 'astro';
import { fotosPorCopiar } from '../../lib/datos';

const TIPOS: Record<string, string> = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

export async function getStaticPaths() {
  return (await fotosPorCopiar()).map((f) => ({ params: { archivo: f.archivo }, props: { origen: f.origen } }));
}

export const GET: APIRoute = async ({ params, props }) => {
  const r = await fetch(props.origen as string, { signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error(`No se pudo bajar la foto ${params.archivo} (${r.status}).`);
  const tipo = TIPOS[String(params.archivo).split('.').pop() ?? ''] ?? 'application/octet-stream';
  return new Response(await r.arrayBuffer(), { headers: { 'Content-Type': tipo } });
};

// Fotos de portada de los comités: se piden al servidor de SINAGUA al momento y el navegador
// las guarda un día (el nombre del archivo cambia cuando el comité sube otra foto).
import type { APIRoute } from 'astro';
import { origenFoto } from '../../lib/datos';

export const prerender = false;

const TIPOS: Record<string, string> = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

export const GET: APIRoute = async ({ params, locals }) => {
  const archivo = String(params.archivo ?? '');
  const origen = await origenFoto(archivo, (locals as { cfContext?: ExecutionContext }).cfContext);
  if (!origen) return new Response('No encontramos esta foto.', { status: 404 });
  try {
    const r = await fetch(origen, { signal: AbortSignal.timeout(60_000) });
    if (!r.ok) return new Response('No se pudo obtener la foto.', { status: 502 });
    const tipo = TIPOS[archivo.split('.').pop() ?? ''] ?? 'application/octet-stream';
    return new Response(r.body, { headers: { 'Content-Type': tipo, 'Cache-Control': 'public, max-age=86400, immutable' } });
  } catch {
    return new Response('No se pudo obtener la foto.', { status: 504 });
  }
};

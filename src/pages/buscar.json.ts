// Índice pequeño para el buscador: solo nombre y lugar de cada comunidad.
import type { APIRoute } from 'astro';
import { cargarDatos, lugar as lugarDe, normalizar } from '../lib/datos';

export const prerender = false;

export const GET: APIRoute = async ({ locals }) => {
  const { comunidades } = await cargarDatos((locals as { cfContext?: ExecutionContext }).cfContext);
  const items = comunidades.map((c) => {
    const lugar = lugarDe(c);
    return { slug: c.slug, nombre: c.nombre, lugar, texto: normalizar(`${c.nombre} ${lugar}`) };
  });
  return new Response(JSON.stringify(items), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=60' } });
};

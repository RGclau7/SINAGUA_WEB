// Índice pequeño para el buscador: solo nombre y lugar de cada comunidad.
import { cargarDatos, lugar as lugarDe, normalizar } from '../lib/datos';

export async function GET() {
  const { comunidades } = await cargarDatos();
  const items = comunidades.map((c) => {
    const lugar = lugarDe(c);
    return { slug: c.slug, nombre: c.nombre, lugar, texto: normalizar(`${c.nombre} ${lugar}`) };
  });
  return new Response(JSON.stringify(items), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}

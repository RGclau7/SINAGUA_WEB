// Datos públicos de las comunidades.
// Al construir el sitio se piden a la API pública de SINAGUA (SINAGUA_API_URL).
// Si no hay API configurada, se usan los datos de ejemplo.
// Aquí solo hay totales: nunca nombres, adeudos individuales, domicilios ni teléfonos.
import ejemplo from '../data/ejemplo.json';

export interface Gasto { concepto: string; monto: number }
export interface Mes { mes: string; entro: number; gastos: Gasto[] }
/** Foto tal como la manda la API: ruta en el servidor, tipo y versión. */
interface FotoApi { url: string; tipo: string; version: string }
export interface Comunidad {
  slug: string;
  nombre: string;
  municipio: string;
  estado: string;
  /** Ubicación para el pin del mapa (opcional). */
  lat: number | null;
  lng: number | null;
  /** Foto que subió el comité, ya copiada al sitio (/fotos/…). Sin foto: color con las iniciales. */
  foto: string | null;
  caja: number;
  familias: number;
  alCorriente: number;
  /** null mientras la comunidad no haya hecho ningún corte. */
  ultimoCorte: { fecha: string; cuadro: boolean } | null;
  meses: Mes[];
}
export interface Datos { actualizado: string; ejemplo?: boolean; comunidades: Comunidad[] }
/** Una foto por copiar al sitio al construirlo: de dónde se baja y con qué nombre queda. */
export interface FotoPorCopiar { archivo: string; origen: string }

const API = ((import.meta.env.SINAGUA_API_URL as string | undefined) ?? '').replace(/\/$/, '');
/** Cuánto se espera a la API antes de avisar que no contesta. */
// Al construir (Cloudflare Pages) se espera más: el servidor gratis de Render tarda ~1 minuto en despertar.
const ESPERA_MS = import.meta.env.DEV ? 15000 : 120000;
let cache: Datos | null = null;
let fotos: FotoPorCopiar[] = [];

/** Solo letras, números y guiones: así nada raro de la API llega a una ruta del sitio. */
const seguro = (t: string) => /^[a-z0-9-]{1,90}$/.test(t);

export async function cargarDatos(): Promise<Datos> {
  // Al construir se lee una sola vez. Con "npm run dev" se vuelve a preguntar en cada visita,
  // para ver al momento lo que el comité cambie en el escritorio.
  if (cache && !import.meta.env.DEV) return cache;
  if (API) {
    let r: Response;
    try {
      // Con tiempo límite: si el servidor acepta la conexión pero no contesta (por ejemplo, se
      // está despertando en la nube), se avisa en vez de quedarse esperando sin fin.
      r = await fetch(`${API}/api/v1/publico/comunidades`, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(ESPERA_MS) });
    } catch (e) {
      const tardo = e instanceof Error && (e.name === 'TimeoutError' || e.name === 'AbortError');
      throw new Error(tardo
        ? `La API pública de SINAGUA (${API}) no contestó en ${ESPERA_MS / 1000} segundos. Revisa que el servidor esté encendido.`
        : `No se pudo conectar con la API pública de SINAGUA (${API}). Revisa que el servidor esté encendido.`);
    }
    if (!r.ok) throw new Error(`La API pública de SINAGUA (${API}) respondió ${r.status}. Revisa que el servidor esté encendido.`);
    const json = (await r.json()) as { data: Omit<Datos, 'comunidades'> & { comunidades: (Omit<Comunidad, 'foto'> & { foto: FotoApi | null })[] } };
    fotos = [];
    const comunidades = json.data.comunidades.filter((c) => seguro(c.slug)).map((c) => {
      let foto: string | null = null;
      const f = c.foto;
      if (f && ['jpg', 'png', 'webp'].includes(f.tipo) && seguro(f.version) && f.url.startsWith('/api/v1/publico/')) {
        const archivo = `${c.slug}-${f.version}.${f.tipo}`;
        fotos.push({ archivo, origen: `${API}${f.url}` });
        foto = `/fotos/${archivo}`;
      }
      return { ...c, foto };
    });
    cache = { actualizado: json.data.actualizado, comunidades };
  } else {
    cache = structuredClone(ejemplo) as Datos;
  }
  cache.comunidades.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  return cache;
}

/** Fotos de los comités que se copian al sitio (para no depender de que el servidor esté despierto). */
export async function fotosPorCopiar(): Promise<FotoPorCopiar[]> {
  await cargarDatos();
  return fotos;
}

/** Portada sin foto: iniciales y un color fijo sacado del nombre (la misma cuenta que el escritorio). */
export function portada(nombre: string) {
  const menores = ['de', 'del', 'la', 'las', 'los', 'el', 'y'];
  const palabras = nombre.split(' ').filter((p) => /^\p{L}/u.test(p) && !menores.includes(p.toLowerCase()));
  const iniciales = palabras.slice(0, 2).map((p) => p[0].toUpperCase()).join('') || '?';
  let h = 0;
  for (const ch of nombre.trim().toLowerCase()) for (let i = 0; i < ch.length; i++) h = (Math.imul(h, 31) + ch.charCodeAt(i)) >>> 0;
  const tono = h % 360;
  return { iniciales, color: `hsl(${tono} 55% 36%)`, claro: `hsl(${(tono + 24) % 360} 60% 46%)` };
}

/** Texto del último corte, o null si todavía no hay. */
export const cuadro = (c: Comunidad) => c.ultimoCorte?.cuadro ?? null;

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const CORTOS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

export const pesos = (n: number) => '$' + Math.round(n).toLocaleString('es-MX');
export const mesCorto = (m: string) => CORTOS[Number(m.slice(5, 7)) - 1];
export const mesLargo = (m: string) => `${MESES[Number(m.slice(5, 7)) - 1]} de ${m.slice(0, 4)}`;
export function fechaLarga(f: string) {
  const [y, m, d] = f.slice(0, 10).split('-').map(Number);
  return `${d} de ${MESES[m - 1]} de ${y}`;
}
export const pct = (c: Comunidad) => Math.round((c.alCorriente / Math.max(c.familias, 1)) * 100);
export const gastoMes = (m: Mes) => m.gastos.reduce((a, g) => a + g.monto, 0);

/** Resumen de los últimos `n` meses. */
export function periodo(c: Comunidad, n: number) {
  const meses = c.meses.slice(-n);
  const entro = meses.reduce((a, m) => a + m.entro, 0);
  const gasto = meses.reduce((a, m) => a + gastoMes(m), 0);
  const porConcepto = new Map<string, number>();
  for (const m of meses) for (const g of m.gastos) porConcepto.set(g.concepto, (porConcepto.get(g.concepto) ?? 0) + g.monto);
  const conceptos = [...porConcepto.entries()].sort((a, b) => b[1] - a[1]).map(([concepto, monto]) => ({ concepto, monto }));
  return { n, meses, entro, gasto, conceptos, desde: meses[0]?.mes, hasta: meses.at(-1)?.mes };
}

/** "Dolores Hidalgo, Guanajuato" sin comas sueltas si falta un dato. */
export const lugar = (c: Comunidad) => [c.municipio, c.estado].filter(Boolean).join(', ');

export const normalizar = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// Datos públicos de las comunidades.
// La página se arma en Cloudflare al momento de cada visita, con los datos del servidor de SINAGUA
// (SINAGUA_API_URL): así lo que un comité publica en el escritorio se ve sin volver a construir.
// "En vivo con respaldo": si el servidor de Render está dormido, se muestra al instante la última
// copia buena (en memoria o la que se guardó al construir) y se despierta al servidor por detrás.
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
  /** Foto que subió el comité, servida por el sitio (/fotos/…). Sin foto: color con las iniciales. */
  foto: string | null;
  caja: number;
  familias: number;
  alCorriente: number;
  /** null mientras la comunidad no haya hecho ningún corte. */
  ultimoCorte: { fecha: string; cuadro: boolean } | null;
  meses: Mes[];
}

export interface Datos { actualizado: string; ejemplo?: boolean; comunidades: Comunidad[] }
type ComunidadApi = Omit<Comunidad, 'foto'> & { foto: FotoApi | null };
interface RespuestaApi { data: { actualizado: string; comunidades: ComunidadApi[] } }
/** Quien atiende la visita: deja seguir trabajando a Cloudflare después de responder. */
export interface Contexto { waitUntil?: (p: Promise<unknown>) => void }

declare const __SINAGUA_API__: string;
const API = (typeof __SINAGUA_API__ === 'string' ? __SINAGUA_API__ : '').replace(/\/$/, '');
/** Datos con menos de esta edad se usan tal cual; más viejos se muestran y se renuevan por detrás. */
const FRESCO_MS = 60_000;
/** Primera visita sin copia en memoria: cuánto se espera al servidor antes de usar el respaldo. */
const ESPERA_MS = 6_000;
/** Para despertar a Render por detrás (tarda cerca de un minuto). */
const DESPERTAR_MS = 100_000;

// Copia que se guardó al construir (integrations/respaldo.mjs). Puede no existir.
const respaldoArchivo = Object.values(import.meta.glob<RespuestaApi>('../data/respaldo.json', { eager: true, import: 'default' }))[0];

let memoria: { datos: Datos; en: number } | null = null;
let renovando: Promise<Datos | null> | null = null;
/** Foto pedida por el sitio → dirección en el servidor. */
const origenes = new Map<string, string>();

/** Solo letras, números y guiones: así nada raro de la API llega a una ruta del sitio. */
const seguro = (t: string) => /^[a-z0-9-]{1,90}$/.test(t);

function convertir(json: RespuestaApi): Datos {
  const comunidades = json.data.comunidades.filter((c) => seguro(c.slug)).map((c) => {
    let foto: string | null = null;
    const f = c.foto;
    if (f && ['jpg', 'png', 'webp'].includes(f.tipo) && seguro(f.version) && f.url.startsWith('/api/v1/publico/')) {
      const archivo = `${c.slug}-${f.version}.${f.tipo}`;
      origenes.set(archivo, `${API}${f.url}`);
      foto = `/fotos/${archivo}`;
    }
    return { ...c, foto };
  });
  comunidades.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  return { actualizado: json.data.actualizado, comunidades };
}

async function pedir(espera: number): Promise<Datos> {
  const r = await fetch(`${API}/api/v1/publico/comunidades`, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(espera) });
  if (!r.ok) throw new Error(`La API pública de SINAGUA respondió ${r.status}.`);
  const datos = convertir((await r.json()) as RespuestaApi);
  memoria = { datos, en: Date.now() };
  return datos;
}

/** Renueva por detrás, una sola vez aunque lleguen varias visitas juntas. */
function renovar(ctx?: Contexto) {
  if (!renovando) {
    renovando = pedir(DESPERTAR_MS).catch(() => null).finally(() => { renovando = null; });
  }
  ctx?.waitUntil?.(renovando);
}

function respaldo(): Datos {
  if (respaldoArchivo?.data) return convertir(respaldoArchivo);
  return { actualizado: new Date().toISOString(), comunidades: [] };
}

export async function cargarDatos(ctx?: Contexto): Promise<Datos> {
  // Sin servidor configurado (por ejemplo, al diseñar en la computadora): datos de ejemplo.
  if (!API) {
    const datos = structuredClone(ejemplo) as Datos;
    datos.comunidades.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    return datos;
  }
  if (memoria && Date.now() - memoria.en < FRESCO_MS) return memoria.datos;
  if (memoria) {
    renovar(ctx);
    return memoria.datos;
  }
  try {
    const listos = await Promise.race([renovando ?? pedir(ESPERA_MS), new Promise<null>((ok) => setTimeout(() => ok(null), ESPERA_MS))]);
    if (listos) return listos;
    throw new Error('El servidor no contestó a tiempo.');
  } catch {
    // El servidor no contestó a tiempo (probablemente dormido): respaldo ahora, y a despertarlo.
    renovar(ctx);
    return respaldo();
  }
}

/** Dirección en el servidor de una foto del sitio, o null si no es una foto conocida. */
export async function origenFoto(archivo: string, ctx?: Contexto): Promise<string | null> {
  if (!origenes.has(archivo)) await cargarDatos(ctx);
  return origenes.get(archivo) ?? null;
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

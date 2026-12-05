// Enlaces de descarga de la app de escritorio de SINAGUA.
//
// Para publicar una versión nueva:
//   1. En github.com/RGclau7/sinagua-descargas (repositorio público) crea un Release nuevo y adjunta los 3 zips
//      de SINAGUA-PARA-COMPARTIR con estos mismos nombres. Los enlaces usan /releases/latest/, así que
//      no cambian: siempre bajan el último Release publicado.
//   2. Actualiza `version` y `fecha`, y vuelve a publicar la web.
//   (Se dejó Google Drive porque con archivos grandes siempre muestra un aviso de virus antes de descargar.)
// Si un enlace se deja vacío, su botón aparece como "Próximamente".

export const app = {
  version: '1.1',
  fecha: 'diciembre de 2026',
};

export type Sistema = 'windows' | 'mac';

export interface Descarga {
  id: string;
  sistema: Sistema;
  titulo: string;
  detalle: string;
  archivo: string;
  tamano: string;
  enlace: string;
}

const descargas: Descarga[] = [
  {
    id: 'windows',
    sistema: 'windows',
    titulo: 'Windows',
    detalle: 'Windows 10 u 11 de 64 bits',
    archivo: 'SINAGUA-Windows.zip',
    tamano: '44 MB',
    enlace: 'https://github.com/RGclau7/sinagua-descargas/releases/latest/download/SINAGUA-Windows.zip',
  },
  {
    id: 'mac-apple',
    sistema: 'mac',
    titulo: 'Mac con chip Apple',
    detalle: 'M1, M2, M3, M4 o más reciente',
    archivo: 'SINAGUA-Mac-AppleSilicon.zip',
    tamano: '47 MB',
    enlace: 'https://github.com/RGclau7/sinagua-descargas/releases/latest/download/SINAGUA-Mac-AppleSilicon.zip',
  },
  {
    id: 'mac-intel',
    sistema: 'mac',
    titulo: 'Mac con Intel',
    detalle: 'Mac con procesador Intel',
    archivo: 'SINAGUA-Mac-Intel.zip',
    tamano: '49 MB',
    enlace: 'https://github.com/RGclau7/sinagua-descargas/releases/latest/download/SINAGUA-Mac-Intel.zip',
  },
];

/** Convierte un enlace de compartir de Google Drive en uno que descarga el archivo directo, sin pantalla de aviso. */
export function enlaceDirecto(enlace: string): string {
  const e = enlace.trim();
  if (!e) return '';
  const id = e.match(/drive\.google\.com\/file\/d\/([\w-]+)/)?.[1] ?? e.match(/drive\.google\.com\/.*[?&]id=([\w-]+)/)?.[1];
  // drive.usercontent con confirm=t baja el archivo directo, sin el aviso de "no se puede analizar en busca de virus"
  // que Drive pone a los archivos grandes (así la persona no sale de la página).
  return id ? `https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t` : e;
}

export const opciones = descargas.map((d) => ({ ...d, url: enlaceDirecto(d.enlace) }));
export const hayDescargas = opciones.some((d) => d.url);

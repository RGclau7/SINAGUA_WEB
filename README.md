# SINAGUA · Página web pública

Sitio informativo para **buscar tu comunidad** y ver un resumen de las cuentas del pozo: lo que entró, lo que se gastó, lo que hay en caja, el % de familias al corriente y si el último corte cuadró. Sin login, sin pagos y sin datos personales.

Hecho con [Astro](https://astro.build) como sitio estático: las páginas se generan al construir, así que cargan rápido y no dependen de que el servidor esté despierto.

## Cómo correrlo

```bash
npm install
npm run dev        # http://localhost:4321
npm run build      # genera la carpeta dist/
npm run preview    # revisa lo construido
```

Requiere Node 20 o más reciente.

## De dónde salen los datos

- Sin configuración, usa los datos de ejemplo de `src/data/ejemplo.json` (se muestra el aviso "datos de ejemplo").
- Con la variable `SINAGUA_API_URL` (por ejemplo `http://localhost:8081`, ver `.env.example`), pide `GET {SINAGUA_API_URL}/api/v1/publico/comunidades` al servidor de SINAGUA.
- **En vivo con respaldo:** el inicio, la página de cada comunidad, el buscador y las fotos se arman en Cloudflare en cada visita (`src/lib/datos.ts`). Lo que un comité publica en el escritorio aparece en menos de un minuto, sin volver a construir. Si el servidor de Render está dormido, la página sale al instante con la última copia buena (en memoria, o la que guardó `integrations/respaldo.mjs` al construir) y por detrás se despierta al servidor.
- Con servidor configurado nunca se muestran los datos de ejemplo.

Solo aparecen las comunidades cuyo administrador encendió **Publicar en la página web** en el escritorio (módulo "Página web"). La API responde `{ "data": { actualizado, comunidades } }` con solo totales:

```json
{
  "slug": "san-isidro",
  "nombre": "San Isidro",
  "municipio": "Dolores Hidalgo",
  "estado": "Guanajuato",
  "lat": 21.1712,
  "lng": -100.9065,
  "foto": { "url": "/api/v1/publico/comunidades/san-isidro/foto?v=abc123", "tipo": "jpg", "version": "abc123" },
  "caja": 36000,
  "familias": 42,
  "alCorriente": 36,
  "ultimoCorte": { "fecha": "2026-10-31", "cuadro": true },
  "meses": [
    { "mes": "2026-11", "entro": 6100, "gastos": [{ "concepto": "Luz de la bomba", "monto": 1100 }] }
  ]
}
```

- `meses`: los últimos 12 meses, con los gastos sumados por concepto (los más chicos van en "Otros gastos").
- `lat`/`lng`: opcionales; sin ellos la comunidad no lleva pin pero sí sale en la lista y en el buscador.
- `ultimoCorte`: `null` si todavía no hay cortes.
- **Nunca** trae nombres de familias, quién debe, domicilios, teléfonos ni nombres del personal.

Las páginas fijas (qué es, términos, privacidad, 404) se generan al construir. Los encabezados de seguridad están en `public/_headers` y, para las páginas en vivo, en `src/middleware.ts` (mantener los dos iguales).

## Imagen de cada comunidad

- Si el comité subió una foto desde el escritorio, el sitio la sirve en `/fotos/…` (la pide al servidor y el navegador la guarda un día).
- Si no, se muestra un **color fijo con las iniciales** de la comunidad (el color sale del nombre; el escritorio enseña el mismo).

El mapa interactivo del inicio (Leaflet, mosaicos de OpenStreetMap con su crédito) se descarga solo cuando aparece en pantalla.

## Publicar en Cloudflare (Workers)

Publicado en Cloudflare Workers con el adaptador `@astrojs/cloudflare` (ver `wrangler.jsonc`).

1. En Cloudflare: Workers & Pages → Create → importar el repositorio de GitHub.
2. Nombre del proyecto: `sinagua-web` (igual que en `wrangler.jsonc`).
3. Comando de compilación: `npm run build` · comando para implementar: `npx wrangler deploy`.
4. Variables de compilación (sin cifrar): `SINAGUA_API_URL=https://sinagua.onrender.com` y `NODE_VERSION=22`.
5. Cada push a `main` vuelve a publicar.

## Pendiente antes de publicar

- Revisar los textos legales con un abogado (son un borrador basado en la LFPDPPP).
- Si se cambian los términos, sube la versión `v1` en `src/components/AvisoTerminos.astro` para que se pida aceptar de nuevo.

## Créditos

- Fotos: Juan Carlos Fonseca Mata, CC BY-SA 4.0, vía Wikimedia Commons.
- Mapas: © colaboradores de OpenStreetMap.

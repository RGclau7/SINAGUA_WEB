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
- Con la variable `SINAGUA_API_URL` (por ejemplo `http://localhost:8081`, ver `.env.example`), pide `GET {SINAGUA_API_URL}/api/v1/publico/comunidades` al servidor de SINAGUA. Con `npm run dev` se piden en cada visita; con `npm run build` se piden una vez y quedan en el sitio.
- Si el servidor no responde, el build falla a propósito: así nunca se publican datos de ejemplo como si fueran reales.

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

Cuando el comité cambie datos, hay que volver a construir el sitio (en Cloudflare Pages, con un "deploy hook" o una vez al día).

## Imagen de cada comunidad

- Si el comité subió una foto desde el escritorio, al construir el sitio se copia a `dist/fotos/` y se muestra.
- Si no, se muestra un **color fijo con las iniciales** de la comunidad (el color sale del nombre; el escritorio enseña el mismo).

El mapa interactivo del inicio (Leaflet, mosaicos de OpenStreetMap con su crédito) se descarga solo cuando aparece en pantalla.

## Publicar en Cloudflare Pages

1. Sube esta carpeta a un repositorio de GitHub.
2. En Cloudflare Pages: crear proyecto → conectar el repositorio.
3. Comando de build: `npm run build` · carpeta de salida: `dist`.
4. (Opcional) variable de entorno `SINAGUA_API_URL`.
5. Cambia `site` en `astro.config.mjs` por el dominio real.

## Pendiente antes de publicar

- Revisar los textos legales con un abogado (son un borrador basado en la LFPDPPP).
- Si se cambian los términos, sube la versión `v1` en `src/components/AvisoTerminos.astro` para que se pida aceptar de nuevo.

## Créditos

- Fotos: Juan Carlos Fonseca Mata, CC BY-SA 4.0, vía Wikimedia Commons.
- Mapas: © colaboradores de OpenStreetMap.

// Encabezados de seguridad también para las páginas que se arman en cada visita
// (public/_headers solo cubre los archivos fijos). Mantener igual que public/_headers.
import { defineMiddleware } from 'astro:middleware';

const ENCABEZADOS: [string, string][] = [
  ["Content-Security-Policy", "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: https://tile.openstreetmap.org; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'; upgrade-insecure-requests"],
  ["Strict-Transport-Security", "max-age=31536000; includeSubDomains"],
  ["X-Content-Type-Options", "nosniff"],
  ["X-Frame-Options", "DENY"],
  ["Referrer-Policy", "strict-origin-when-cross-origin"],
  ["Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()"],
  ["Cross-Origin-Opener-Policy", "same-origin"],
];

export const onRequest = defineMiddleware(async (_ctx, next) => {
  const r = await next();
  for (const [k, v] of ENCABEZADOS) if (!r.headers.has(k)) r.headers.set(k, v);
  return r;
});

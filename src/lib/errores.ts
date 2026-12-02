import { supabase } from './supabase';
import { visitante } from './contador';
import { recargarUnaVez } from './recargaVersion';

// Errores que le aparecen a la gente en el sitio: se mandan a Supabase y
// llega un aviso por Telegram. Sin datos de la persona: el mensaje, la
// pantalla, el navegador y la versión del sitio.

const SITIO_REAL = typeof location !== 'undefined' && location.hostname === 'tucuoficios.net.ar';

/** Ruido que no depende del sitio: extensiones del navegador, cortes de red, etc. */
const IGNORAR = [
  /ResizeObserver loop/i,
  /^Script error\.?$/i,
  /extension:\/\//i,
  /Non-Error promise rejection/i,
  /AbortError|The operation was aborted|signal is aborted/i,
  /^(TypeError: )?(Failed to fetch|Load failed|NetworkError when attempting to fetch resource\.?)$/i,
];

const enviados = new Set<string>();

/** "Chrome 131 · Android", "Safari 17 · iPhone", "Instagram · iPhone", etc. */
export function navegadorCorto(ua: string): string {
  const so = /iPhone|iPad/.test(ua) ? 'iPhone' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac OS/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : 'otro';
  if (/Instagram/.test(ua)) return `Instagram · ${so}`;
  if (/FBAN|FBAV/.test(ua)) return `Facebook · ${so}`;
  const reglas: [RegExp, string][] = [
    [/SamsungBrowser\/(\d+)/, 'Samsung Internet'],
    [/Edg\/(\d+)/, 'Edge'],
    [/OPR\/(\d+)/, 'Opera'],
    [/(?:Firefox|FxiOS)\/(\d+)/, 'Firefox'],
    [/(?:CriOS|Chrome)\/(\d+)/, 'Chrome'],
    [/Version\/(\d+).*Safari/, 'Safari'],
  ];
  for (const [re, nombre] of reglas) {
    const m = ua.match(re);
    if (m) return `${nombre} ${m[1]} · ${so}`;
  }
  return so;
}

export function reportarError(mensaje: string, donde?: string): void {
  try {
    if (!SITIO_REAL) return;
    const msg = (mensaje || '').trim().slice(0, 300);
    if (!msg || IGNORAR.some((re) => re.test(msg))) return;
    if (donde && /extension:\/\//i.test(donde)) return;
    const clave = `${msg}|${donde ?? ''}`;
    if (enviados.has(clave) || enviados.size >= 5) return; // cada error una vez, y hasta 5 por visita
    enviados.add(clave);
    setTimeout(() => {
      void supabase
        .rpc('registrar_error', {
          p_mensaje: msg,
          p_donde: donde?.slice(0, 200) ?? null,
          p_pantalla: location.pathname,
          p_navegador: navegadorCorto(navigator.userAgent),
          // Versión y fecha de publicación (así se distingue una pestaña vieja)
          p_version: `${__APP_VERSION__} ${__BUILD_DATE__.slice(5, 10)}`,
          p_visitante: visitante(),
        })
        .then(() => undefined, () => undefined);
    }, 0);
  } catch {
    // Si falla el aviso, no hacemos nada: no puede romper la página
  }
}

const textoDe = (e: unknown): string =>
  e instanceof Error ? `${e.name}: ${e.message}` : typeof e === 'string' ? e : (() => { try { return JSON.stringify(e); } catch { return String(e); } })();

/** Se llama una vez al arrancar */
export function escucharErrores(): void {
  if (typeof window === 'undefined') return;

  // Pestaña de una versión anterior que pide archivos que ya no existen: recargamos una vez
  window.addEventListener('vite:preloadError', (ev) => {
    if (recargarUnaVez()) ev.preventDefault();
  });

  window.addEventListener('error', (ev) => {
    if (!ev.error && !ev.message) return; // recursos que no cargan (una foto): no es un error del código
    const donde = ev.filename ? `${ev.filename.replace(location.origin, '')}:${ev.lineno}:${ev.colno}` : undefined;
    reportarError(ev.error ? textoDe(ev.error) : ev.message, donde);
  });

  window.addEventListener('unhandledrejection', (ev) => {
    reportarError(textoDe(ev.reason), 'promesa sin manejar');
  });
}

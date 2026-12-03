// Recuerda (solo en este celular) a qué profesionales les escribió la persona por WhatsApp,
// para preguntarle unos días después si lo contrató y quiere recomendarlo.
const CLAVE = 'tucu_contactos';
const LISTOS = 'tucu_reco_listos';
const DIA = 86400000;

type Mapa = Record<string, number>;
const leer = <T,>(k: string, def: T): T => {
  try { return JSON.parse(localStorage.getItem(k) || '') as T; } catch { return def; }
};
const guardar = (k: string, v: unknown) => {
  try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin almacenamiento */ }
};

export function anotarContacto(jobId: string) {
  const m = leer<Mapa>(CLAVE, {});
  if (m[jobId]) return; // se queda con la primera vez
  m[jobId] = Date.now();
  const ordenados = Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 30);
  guardar(CLAVE, Object.fromEntries(ordenados));
}

/** El profesional más reciente al que le escribió hace entre 2 y 45 días y todavía no le preguntamos. */
export function pendienteDeRecomendar(idsDisponibles: Set<string>): string | null {
  const m = leer<Mapa>(CLAVE, {});
  const listos = new Set(leer<string[]>(LISTOS, []));
  const ahora = Date.now();
  const candidatos = Object.entries(m)
    .filter(([id, t]) => !listos.has(id) && idsDisponibles.has(id) && ahora - t >= 2 * DIA && ahora - t <= 45 * DIA)
    .sort((a, b) => b[1] - a[1]);
  return candidatos[0]?.[0] ?? null;
}

export function marcarPreguntado(jobId: string) {
  const l = leer<string[]>(LISTOS, []);
  if (!l.includes(jobId)) guardar(LISTOS, [...l, jobId].slice(-100));
}

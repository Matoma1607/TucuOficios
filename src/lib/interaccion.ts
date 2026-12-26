// Espera la primera señal de que hay una persona: tocar, mover el mouse, usar la rueda o el teclado.
// La mayoría de los robots abre la página y no hace nada de eso.
// El evento "scroll" no sirve de señal: también lo dispara el propio sitio al cambiar de pantalla.

const SENALES = ['pointerdown', 'pointermove', 'touchstart', 'wheel', 'keydown', 'click'] as const;

let huboPersona = false;
let escuchando = false;
let pendientes: (() => void)[] = [];

function alMoverse(e: Event) {
  if (!e.isTrusted) return; // eventos inventados por un programa
  huboPersona = true;
  SENALES.forEach((s) => window.removeEventListener(s, alMoverse, true));
  const lista = pendientes;
  pendientes = [];
  lista.forEach((fn) => fn());
}

/** Ejecuta fn cuando la persona hace algo (enseguida, si ya lo hizo). */
export function cuandoHayaPersona(fn: () => void) {
  if (huboPersona) {
    fn();
    return;
  }
  pendientes.push(fn);
  if (escuchando) return;
  escuchando = true;
  SENALES.forEach((s) => window.addEventListener(s, alMoverse, { capture: true, passive: true }));
}

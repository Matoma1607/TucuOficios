import { useEffect, useState } from 'react';
import { X } from 'lucide-react';

const CLAVE = 'tucu_globo_chat';

/** Marca el globito como visto (también se llama al abrir el chat). */
export function globoChatVisto() {
  try { localStorage.setItem(CLAVE, '1'); } catch { /* sin almacenamiento */ }
}

/**
 * Globito que invita a usar el asistente. Aparece una sola vez, a los 20 segundos,
 * y no vuelve: ni si lo cierra, ni si abre el chat.
 * En el celu sale debajo del botón "Ayuda" de la cabecera; en compu, arriba del botón flotante.
 */
export default function GloboChat({ hidden = false, onOpen }: { hidden?: boolean; onOpen: () => void }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let visto = false;
    try { visto = localStorage.getItem(CLAVE) === '1'; } catch { visto = true; }
    if (visto) return;
    const t = setTimeout(() => setVisible(true), 20000);
    return () => clearTimeout(t);
  }, []);

  if (!visible || hidden) return null;

  const cerrar = () => { setVisible(false); globoChatVisto(); };
  const abrir = () => { cerrar(); onOpen(); };

  return (
    <div
      role="status"
      className="fixed z-[85] right-3 top-[64px] sm:top-auto sm:right-6 sm:bottom-[92px] w-[272px] animate-[globo_.35s_ease-out]"
    >
      <div className="relative bg-white rounded-2xl border border-gray-200 shadow-[0_12px_32px_rgba(15,23,42,0.18)] pl-4 pr-9 py-3">
        {/* Piquito: arriba en el celu (apunta al botón Ayuda), abajo en compu (apunta al botón flotante) */}
        <span aria-hidden="true" className="absolute right-9 -top-[7px] sm:top-auto sm:-bottom-[7px] sm:right-5 w-3.5 h-3.5 bg-white border-l border-t sm:border-l-0 sm:border-t-0 sm:border-r sm:border-b border-gray-200 rotate-45" />
        <button type="button" onClick={abrir} className="text-left block">
          <span className="block text-[15px] font-semibold text-brand-dark leading-snug">¿Se rompió algo?</span>
          <span className="block text-sm text-gray-600 leading-snug mt-0.5">Contame qué pasó y te digo quién lo arregla.</span>
        </button>
        <button
          type="button"
          onClick={cerrar}
          aria-label="Cerrar"
          className="absolute top-2 right-2 w-7 h-7 inline-flex items-center justify-center rounded-full text-gray-400 hover:bg-gray-100 hover:text-gray-700"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

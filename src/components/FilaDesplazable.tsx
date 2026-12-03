import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * Fila de fichas con desplazamiento horizontal.
 * En celular se desliza con el dedo; en compu aparecen flechas cuando hay más fichas a los costados.
 */
export default function FilaDesplazable({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [izq, setIzq] = useState(false);
  const [der, setDer] = useState(false);

  const medir = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setIzq(el.scrollLeft > 4);
    setDer(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    Array.from(el.children).forEach((c) => ro.observe(c));
    el.addEventListener('scroll', medir, { passive: true });
    return () => {
      ro.disconnect();
      el.removeEventListener('scroll', medir);
    };
  }, [medir, children]);

  const mover = (dir: 1 | -1) => {
    const el = ref.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.7, behavior: 'smooth' });
  };

  // Difuminado solo del lado donde hay más fichas
  const mask = `linear-gradient(to right, ${izq ? 'transparent, black 48px' : 'black'}, ${der ? 'black calc(100% - 48px), transparent' : 'black'})`;

  const flecha = 'hidden md:flex absolute top-1/2 -translate-y-1/2 z-10 w-9 h-9 items-center justify-center rounded-full bg-white border border-gray-200 shadow-sm text-gray-700 hover:border-gray-400 hover:text-gray-900';

  return (
    <div className="relative flex-grow min-w-0">
      <div ref={ref} className={`flex overflow-x-auto no-scrollbar gap-2 ${className}`} style={{ maskImage: mask, WebkitMaskImage: mask }}>
        {children}
      </div>
      {izq && (
        <button type="button" onClick={() => mover(-1)} className={`${flecha} left-0`} aria-label="Ver categorías anteriores">
          <ChevronLeft className="w-5 h-5" aria-hidden="true" />
        </button>
      )}
      {der && (
        <button type="button" onClick={() => mover(1)} className={`${flecha} right-0`} aria-label="Ver más categorías">
          <ChevronRight className="w-5 h-5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

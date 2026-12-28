import { esTemporadaFiestas } from '../lib/fiestas';
import { LOGO_CAJA, LOGO_OFICIOS, LOGO_TUCU } from '../lib/logoTrazos';

const { x, y, ancho, alto } = LOGO_CAJA;

/**
 * Logo de TucuOficios: el mismo dibujo en todas las páginas. El tamaño sale del texto que lo rodea (font-size).
 * Del 8/12 al 6/1 lleva un gorrito navideño encima, sin mover ni cambiar el logo.
 */
export default function Logo({ className = '', sobreOscuro = false }: {
  className?: string;
  /** Sobre fondo azul: "Tucu" va en blanco */
  sobreOscuro?: boolean;
}) {
  return (
    <span className={`relative inline-block align-middle w-[6.35em] ${className}`} translate="no">
      <svg viewBox={`${x} ${y} ${ancho} ${alto}`} className="block w-full h-auto" role="img" aria-label="TucuOficios">
        <path d={LOGO_TUCU} fill={sobreOscuro ? '#FFFFFF' : '#00245A'} />
        <path d={LOGO_OFICIOS} fill="#FF5A12" />
      </svg>
      {esTemporadaFiestas() && (
        <img
          src="/gorrito.webp"
          alt=""
          width={314}
          height={310}
          className="absolute left-[90.3%] -top-[16.5%] w-[16%] max-w-none h-auto pointer-events-none"
        />
      )}
    </span>
  );
}

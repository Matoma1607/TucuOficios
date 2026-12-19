// Logo de TucuOficios: "Tucu" azul + "Oficios" naranja en Montserrat Black, con la curva naranja abajo.
// La fuente se carga en index.html solo con las letras del logo (pesa casi nada).
export default function Logo({
  className = '',
  curva = true,
  sobreOscuro = false,
}: {
  className?: string;
  curva?: boolean;
  /** Sobre fondo azul: "Tucu" va en blanco */
  sobreOscuro?: boolean;
}) {
  return (
    <span className={`relative inline-block font-logo leading-none ${sobreOscuro ? 'text-white' : 'text-brand-dark'} ${curva ? 'pb-[0.27em]' : ''} ${className}`} translate="no">
      Tucu<span className="text-brand-strong">Oficios</span>
      {curva && (
        <svg
          viewBox="0 0 100 10"
          preserveAspectRatio="none"
          className="absolute bottom-0 left-[22%] w-[76%] h-[0.26em]"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M0 9.8C24 3 60 -0.4 100 2.2C64 3.8 32 6 0 9.8Z" fill="#FF7A1A" />
        </svg>
      )}
    </span>
  );
}

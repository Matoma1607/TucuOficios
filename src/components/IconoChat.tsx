import type { SVGProps } from 'react';

interface Props extends SVGProps<SVGSVGElement> {
  /** Relleno del globo de adelante: el color del fondo, para que tape al de atrás */
  relleno?: string;
}

/** Ícono de ayuda: dos globos de charla (uno con líneas, otro con puntitos). Trazo en el color del texto. */
export default function IconoChat({ relleno = '#1E2A5A', ...props }: Props) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M13.2 10.6C14.4 6.8 17.6 4.5 21.4 4.5c4.7 0 8.1 3.2 8.1 7.2 0 2.1-.9 3.9-2.4 5.2.2 1.3 1 2.5 2.2 3.3-2.3.3-4.4-.3-5.9-1.5-.6.1-1.3.2-2 .2" />
      <circle cx="18.2" cy="11.6" r=".7" />
      <circle cx="21.5" cy="11.6" r=".7" />
      <circle cx="24.8" cy="11.6" r=".7" />
      <path
        d="M7 13.5h9.5a4 4 0 0 1 4 4v3.2a4 4 0 0 1-4 4h-6.3l-3.7 3.3v-3.3H7a4 4 0 0 1-4-4v-3.2a4 4 0 0 1 4-4z"
        fill={relleno}
      />
      <path d="M7.5 18h8" />
      <path d="M7.5 21h5.5" />
    </svg>
  );
}

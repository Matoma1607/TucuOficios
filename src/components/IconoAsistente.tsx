import type { SVGProps } from 'react';

interface Props extends SVGProps<SVGSVGElement> {
  /** Color del auricular y el micrófono */
  auricular?: string;
  /** Color de los ojos y la sonrisa */
  cara?: string;
}

/** Ícono del asistente: globo de charla con carita y auricular (atención, no robot). */
export default function IconoAsistente({ auricular = '#FF7A1A', cara = '#1E2A5A', ...props }: Props) {
  return (
    <svg viewBox="7 10 34 29" fill="none" {...props}>
      <path d="M11.5 24 A12.5 12.5 0 0 1 36.5 24" stroke={auricular} strokeWidth="2.6" strokeLinecap="round" />
      <rect x="8.6" y="21.5" width="5.2" height="8" rx="2.4" fill={auricular} />
      <rect x="34.2" y="21.5" width="5.2" height="8" rx="2.4" fill={auricular} />
      <path
        d="M17.2 16.5h13.6a4.2 4.2 0 0 1 4.2 4.2v7.4a4.2 4.2 0 0 1-4.2 4.2h-8.2l-4.4 3.6v-3.6h-1a4.2 4.2 0 0 1-4.2-4.2v-7.4a4.2 4.2 0 0 1 4.2-4.2z"
        fill="#FFFFFF"
      />
      <circle cx="20.6" cy="22.6" r="1.6" fill={cara} />
      <circle cx="27.4" cy="22.6" r="1.6" fill={cara} />
      <path d="M20.4 26.4q3.6 3 7.2 0" stroke={cara} strokeWidth="1.7" strokeLinecap="round" />
      <path d="M36.8 29.4q0 6-7 6.4" stroke={auricular} strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="29.4" cy="35.8" r="1.8" fill={auricular} />
    </svg>
  );
}

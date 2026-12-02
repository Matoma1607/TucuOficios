// Silueta de los cerros tucumanos para el pie de página: atrás el macizo del Aconquija
// (alto y ancho, con nieve), al medio las lomas de San Javier y adelante las yungas.
// Dibujada a mano en SVG: pesa casi nada y se ve nítida en cualquier pantalla.
export default function CerrosTucuman({
  className = '',
  viewBox = '0 24 1440 176',
}: {
  className?: string;
  /** En el celular se usa un encuadre centrado en el macizo y el sol */
  viewBox?: string;
}) {
  return (
    <svg
      viewBox={viewBox}
      preserveAspectRatio="xMidYMax slice"
      className={`block w-full ${className}`}
      aria-hidden="true"
      focusable="false"
    >
      {/* Sol */}
      <circle cx="1012" cy="74" r="18" fill="#FF7A1A" />
      {/* Aconquija: un macizo ancho con la cumbre irregular */}
      <path
        fill="#46558C"
        d="M0 200V128c60-8 110-16 160-12 50 4 90-12 140-16 40-3 70 8 110 4 40-4 70-18 110-20 40-2 70 8 100 4 40-6 80-36 120-44 30-6 50 2 75-4 25-6 45 2 70 6 30 4 55-2 80 6 35 10 65 28 105 36 40 8 80 2 120 8 40 6 80-4 120 2 50 6 90 14 130 10v92z"
      />
      {/* Nieve en la cumbre */}
      <path
        fill="#DDE3F0"
        d="M740 44c30-6 50 2 75-4 25-6 45 2 70 6 30 4 55-2 80 6l-15 4-15-3-17 7-18-5-20 4-18-7-17 4-17-6-18 5-18-4-17 6-17-7z"
      />
      {/* San Javier: lomas suaves, al medio */}
      <path
        fill="#2F3D74"
        d="M0 200v-50c90-22 200-30 300-24 100 6 170-14 280-12 110 2 180 20 300 12 120-8 210-20 320-10 100 9 180 6 240 2v82z"
      />
      {/* Yungas: adelante, se funden con el pie */}
      <path
        fill="#1E2A5A"
        d="M0 200v-34c160-16 300 8 460-6 160-14 300 10 460-2 160-12 320 8 520-10v52z"
      />
    </svg>
  );
}

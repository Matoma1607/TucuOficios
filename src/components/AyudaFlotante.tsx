import IconoChat from './IconoChat';

/**
 * Botón flotante de ayuda (solo en compu: en el celular está arriba, en la cabecera,
 * para no tapar el WhatsApp de las tarjetas). La invitación a usarlo la hace GloboChat.
 */
export default function AyudaFlotante({ hidden = false, onOpen }: { hidden?: boolean; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label="Ayuda: preguntas frecuentes"
      tabIndex={hidden ? -1 : 0}
      aria-hidden={hidden}
      className={`fixed z-[80] right-4 bottom-[calc(84px+env(safe-area-inset-bottom))] sm:right-6 sm:bottom-6 h-14 w-14 rounded-full bg-brand-dark text-white ring-1 ring-white/60 shadow-[0_8px_24px_rgba(15,23,42,0.25)] hover:bg-[#0D3574] hidden sm:inline-flex items-center justify-center transition-all duration-300 ${
        hidden ? 'opacity-0 translate-y-2 pointer-events-none' : 'opacity-100 translate-y-0'
      }`}
    >
      <IconoChat className="w-8 h-8 flex-none" aria-hidden="true" />
    </button>
  );
}

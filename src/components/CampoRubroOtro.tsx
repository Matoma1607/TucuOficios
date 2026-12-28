/** Campo que aparece cuando eligen "Otros servicios" u "Otros productos": qué hacen, en pocas palabras. */
export default function CampoRubroOtro({ id, value, onChange, error, grande }: { id: string; value: string; onChange: (v: string) => void; error?: string; grande?: boolean }) {
  return (
    <div>
      <label htmlFor={id} className={grande ? 'block mb-2 text-[15px] font-bold text-brand-dark' : 'block mb-2 ml-1 text-sm font-medium text-gray-700'}>¿Cuál es tu rubro?{!grande && ' *'}</label>
      <input
        id={id}
        type="text"
        maxLength={40}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        placeholder="Ej.: service de máquinas de coser"
        className={`w-full bg-white outline-none ${grande ? 'h-[54px] border-[1.5px] rounded-xl px-4 text-[17px]' : 'border rounded-lg py-3 px-3'} transition-colors ${
          error ? 'border-red-300 focus:border-red-500' : 'border-gray-300 focus:border-gray-900'
        }`}
      />
      {error && <p id={`${id}-error`} className="mt-1.5 text-[13px] font-semibold text-red-700">{error}</p>}
      <p className="mt-1.5 text-[13px] text-gray-500">Se mostrará en tu publicación en lugar de «Otros». Si otros profesionales lo usan, lo agregamos como rubro.</p>
    </div>
  );
}

/** Valida lo escrito: entre 2 y 40 letras. Devuelve el error o null. */
export function errorRubroOtro(v: string): string | null {
  const t = v.trim();
  if (t.length < 2) return 'Escribí tu rubro';
  if (t.length > 40) return 'Hasta 40 letras';
  return null;
}

/** Campo que aparece cuando eligen "Otros servicios" u "Otros productos": qué hacen, en pocas palabras. */
export default function CampoRubroOtro({ id, value, onChange, error }: { id: string; value: string; onChange: (v: string) => void; error?: string }) {
  return (
    <div>
      <div className="flex justify-between items-center mb-2 ml-1">
        <label htmlFor={id} className="text-sm font-medium text-gray-700">¿Cuál es tu rubro? *</label>
        {error && <span className="text-xs font-medium text-red-600">{error}</span>}
      </div>
      <input
        id={id}
        type="text"
        maxLength={40}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Ej.: service de máquinas de coser"
        className={`w-full bg-white border rounded-lg py-3 px-3 outline-none transition-colors ${
          error ? 'border-red-300 focus:border-red-500' : 'border-gray-300 focus:border-gray-900'
        }`}
      />
      <p className="mt-1.5 ml-1 text-xs text-gray-500">Se mostrará en tu publicación en lugar de «Otros». Si otros profesionales lo usan, lo agregamos como rubro.</p>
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

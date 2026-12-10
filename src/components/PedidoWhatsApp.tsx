import { useState } from 'react';
import { Megaphone } from 'lucide-react';
import PedidoModal from './PedidoModal';

// Cuando alguien no encuentra lo que busca, puede dejar un pedido:
// se publica en /pedidos y los profesionales le escriben.
export default function PedidoWhatsApp({ que, zona, rubro }: { que?: string | null; zona?: string | null; rubro?: string | null }) {
  const [abierto, setAbierto] = useState(false);
  const texto = que ? `Busco ${que.trim()}${zona ? ` en ${zona}` : ''}. ` : '';
  return (
    <div className="mt-5 max-w-md mx-auto rounded-xl border border-emerald-200 bg-emerald-50/60 px-5 py-4 text-center">
      <p className="font-semibold text-gray-900">¿No encontraste lo que buscabas?</p>
      <p className="mt-1 text-sm text-gray-600">Dejá tu pedido y los profesionales que puedan hacerlo te escriben a tu WhatsApp.</p>
      <button
        type="button"
        onClick={() => setAbierto(true)}
        className="mt-3 inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold"
      >
        <Megaphone className="w-4 h-4" aria-hidden="true" />
        Dejá tu pedido
      </button>
      {abierto && <PedidoModal texto={texto} zona={zona} rubro={rubro} onClose={() => setAbierto(false)} />}
    </div>
  );
}

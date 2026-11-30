import { MessageCircle } from 'lucide-react';

// Prueba: cuando alguien no encuentra lo que busca, que nos cuente qué necesita
// por WhatsApp. Si llegan seguido, vale la pena armar una sección de pedidos.

const WA_TUCUOFICIOS = '5493813217398';

export function linkPedido(que?: string | null, zona?: string | null): string {
  const busco = que ? que.trim() : 'a alguien';
  const donde = zona ? ` en ${zona}` : '';
  const texto = `Hola TucuOficios 👋 Busco ${busco}${donde} y no encontré en el sitio. Lo que necesito es: `;
  return `https://wa.me/${WA_TUCUOFICIOS}?text=${encodeURIComponent(texto)}`;
}

export default function PedidoWhatsApp({ que, zona }: { que?: string | null; zona?: string | null }) {
  return (
    <div className="mt-5 max-w-md mx-auto rounded-xl border border-emerald-200 bg-emerald-50/60 px-5 py-4 text-center">
      <p className="font-semibold text-gray-900">¿No encontraste lo que buscabas?</p>
      <p className="mt-1 text-sm text-gray-600">Contanos qué necesitás y te ayudamos a encontrar a alguien.</p>
      <a
        href={linkPedido(que, zona)}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-3 inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold"
      >
        <MessageCircle className="w-4 h-4" aria-hidden="true" />
        Contanos por WhatsApp
      </a>
    </div>
  );
}

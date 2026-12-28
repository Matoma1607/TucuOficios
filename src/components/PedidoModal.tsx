import { soloTelefono } from '../lib/whatsapp';
import { useEffect, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { X, Loader2, CheckCircle2 } from 'lucide-react';
import { CATEGORIES_CONFIG, SECTIONS } from '../types';
import OpcionesZona from './OpcionesZona';
import { crearPedido } from '../services/pedidos';

interface Props {
  rubro?: string | null;
  zona?: string | null;
  texto?: string | null;
  onClose: () => void;
}

const campo =
  'w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-[16px] sm:text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-dark/30 focus:border-brand-dark';

/** Formulario para que un vecino deje lo que necesita. Queda en revisión antes de publicarse. */
export default function PedidoModal({ rubro, zona, texto, onClose }: Props) {
  const [que, setQue] = useState(texto ?? '');
  const [cat, setCat] = useState(rubro && CATEGORIES_CONFIG.some((c) => c.id === rubro) ? rubro : '');
  const [donde, setDonde] = useState(zona ?? '');
  const [nombre, setNombre] = useState('');
  const [wa, setWa] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');
  const [listo, setListo] = useState(false);

  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (que.trim().length < 10) return setError('Contá qué necesitás en pocas palabras (al menos 10 letras).');
    if (!donde) return setError('Elegí tu zona.');
    if (nombre.trim().length < 2) return setError('Escribí tu nombre.');
    if (wa.replace(/\D/g, '').length < 10) return setError('Escribí tu WhatsApp con código de área, por ejemplo 381 4123456.');
    setEnviando(true);
    try {
      await crearPedido({ texto: que, rubro: cat || null, zona: donde, nombre, whatsapp: wa });
      setListo(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setEnviando(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pedido-titulo"
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md max-h-[92vh] overflow-y-auto bg-white rounded-t-2xl sm:rounded-2xl p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id="pedido-titulo" className="text-lg font-bold text-gray-900">
            {listo ? '¡Listo, recibimos tu pedido!' : 'Contanos qué necesitás'}
          </h2>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="p-1 -m-1 text-gray-500 hover:text-gray-900">
            <X className="w-5 h-5" />
          </button>
        </div>

        {listo ? (
          <div className="mt-4 space-y-4">
            <CheckCircle2 className="w-10 h-10 text-emerald-600" aria-hidden="true" />
            <p className="text-gray-700 leading-relaxed">
              Lo revisamos y lo publicamos en <strong>Pedidos</strong> por 7 días. Los profesionales de la zona que puedan ayudarte te
              van a escribir a tu WhatsApp.
            </p>
            <button type="button" onClick={onClose} className="w-full rounded-lg bg-brand-dark text-white font-semibold py-3 hover:opacity-95">
              Entendido
            </button>
          </div>
        ) : (
          <form onSubmit={enviar} className="mt-4 space-y-3" noValidate>
            <p className="text-sm text-gray-600 -mt-1">
              Lo publicamos en Pedidos y los profesionales que puedan hacerlo te escriben a tu WhatsApp. Es gratis.
            </p>
            <label className="block">
              <span className="text-sm font-medium text-gray-800">¿Qué necesitás?</span>
              <textarea
                value={que}
                onChange={(e) => setQue(e.target.value.slice(0, 280))}
                rows={3}
                placeholder="Ej.: Se me rompió la canilla del baño y pierde agua"
                className={`${campo} mt-1 resize-none`}
              />
              <span className="block text-right text-xs text-gray-400">{que.length}/280</span>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-sm font-medium text-gray-800">Rubro <span className="font-normal text-gray-500">(opcional)</span></span>
                <select value={cat} onChange={(e) => setCat(e.target.value)} className={`${campo} mt-1`}>
                  <option value="">No sé</option>
                  {SECTIONS.map((s) => (
                    <optgroup key={s.id} label={s.id}>
                      {CATEGORIES_CONFIG.filter((c) => c.section === s.id).map((c) => (
                        <option key={c.id} value={c.id}>{c.label}</option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-sm font-medium text-gray-800">Zona</span>
                <select value={donde} onChange={(e) => setDonde(e.target.value)} className={`${campo} mt-1`}>
                  <option value="">Elegí</option>
                  <OpcionesZona conTodoTucuman={false} />
                </select>
              </label>
            </div>
            <label className="block">
              <span className="text-sm font-medium text-gray-800">Tu nombre</span>
              <input value={nombre} onChange={(e) => setNombre(e.target.value.slice(0, 40))} autoComplete="given-name" className={`${campo} mt-1`} />
            </label>
            <label className="block">
              <span className="text-sm font-medium text-gray-800">Tu WhatsApp</span>
              <input
                value={wa}
                onChange={(e) => setWa(soloTelefono(e.target.value))}
                inputMode="tel"
                autoComplete="tel"
                placeholder="381 4123456"
                className={`${campo} mt-1`}
              />
            </label>
            <p className="text-xs text-gray-500 leading-relaxed">
              Tu pedido se publica 7 días con tu primer nombre y tu zona. Tu número no se muestra en el sitio: solo lo ven los profesionales
              con cuenta que quieran escribirte. Más info en la{' '}
              <Link to="/privacidad" target="_blank" className="underline text-gray-700">Política de privacidad</Link>.
            </p>
            {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
            <button
              type="submit"
              disabled={enviando}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-brand-dark text-white font-semibold py-3 hover:opacity-95 disabled:opacity-60"
            >
              {enviando && <Loader2 className="w-4 h-4 animate-spin" />}
              Enviar pedido
            </button>
          </form>
        )}
      </div>
    </div>,
    document.body,
  );
}

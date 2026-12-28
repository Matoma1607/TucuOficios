import { soloTelefono } from '../lib/whatsapp';
import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Loader2 } from 'lucide-react';
import Logo from './Logo';
import { pedirBajaCatalogo, type TipoBaja } from '../services/catalogo';

const WA_OFICIAL = 'https://wa.me/5493813217398';

const TEXTOS: Record<TipoBaja, { titulo: string; etiqueta: string; intro: string[]; boton: string; listo: string }> = {
  baja: {
    etiqueta: 'Botón de baja',
    titulo: 'Dar de baja mi catálogo',
    intro: [
      'Completá estos datos y pedimos la baja de tu catálogo. No hace falta entrar con tu cuenta.',
      'No hay permanencia mínima. Si ya pagaste el mes, no se devuelve, pero tu tienda sigue visible hasta que termine. Si preferís que la saquemos ya, contalo abajo.',
    ],
    boton: 'Pedir la baja',
    listo: 'Recibimos tu pedido de baja.',
  },
  arrepentimiento: {
    etiqueta: 'Botón de arrepentimiento',
    titulo: 'Arrepentirme de la contratación',
    intro: [
      'Tenés 10 días corridos desde el alta de tu catálogo para arrepentirte, sin costo y sin dar explicaciones. No hace falta entrar con tu cuenta.',
      'Si ya pagaste algo, te devolvemos el total por el mismo medio en que pagaste.',
    ],
    boton: 'Enviar arrepentimiento',
    listo: 'Recibimos tu arrepentimiento.',
  },
};

const campo = 'w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-[15px] text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-brand-dark focus:ring-2 focus:ring-brand-dark/15';

export default function BajaCatalogoPage({ tipo }: { tipo: TipoBaja }) {
  const t = TEXTOS[tipo];
  const [nombre, setNombre] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [alias, setAlias] = useState('');
  const [motivo, setMotivo] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');
  const [codigo, setCodigo] = useState<string | null>(null);

  useEffect(() => {
    document.title = `${t.titulo} | TucuOficios`;
    setCodigo(null);
    setError('');
  }, [t.titulo]);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (nombre.trim().length < 3) return setError('Escribí tu nombre y apellido.');
    if (whatsapp.replace(/\D/g, '').length < 10) return setError('Escribí tu WhatsApp con característica, por ejemplo 381 555-1234.');
    if (alias.trim().length < 3) return setError('Escribí el link de tu tienda.');
    setEnviando(true);
    try {
      setCodigo(await pedirBajaCatalogo({ tipo, nombre, whatsapp, alias, motivo }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos enviar el pedido.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-gray-900">
      <nav className="fixed top-0 w-full bg-white/80 backdrop-blur-md z-50 border-b border-gray-100">
        <div className="max-w-4xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/" className="group flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors">
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
            Volver
          </Link>
          <span className="text-lg font-extrabold tracking-tight text-gray-900" translate="no"><Logo /></span>
        </div>
      </nav>

      <main className="max-w-xl mx-auto px-6 pt-28 pb-24">
        <p className="inline-flex px-3 py-1 bg-gray-100 rounded-full text-xs font-medium text-gray-600">{t.etiqueta}</p>
        <h1 className="mt-4 text-3xl font-bold tracking-tight">{t.titulo}</h1>

        {codigo ? (
          <section role="status" className="mt-8 rounded-2xl border border-gray-200 p-6">
            <CheckCircle2 className="w-8 h-8 text-emerald-600" aria-hidden="true" />
            <p className="mt-3 text-lg font-semibold">{t.listo}</p>
            <p className="mt-4 text-sm text-gray-600">Tu número de gestión es</p>
            <p className="mt-1 text-3xl font-extrabold tracking-wider text-brand-dark select-all">{codigo}</p>
            <p className="mt-4 text-gray-600 leading-relaxed">
              Guardalo por si necesitás hacer un reclamo. Te escribimos por WhatsApp dentro de las 24 horas para confirmarlo.
            </p>
            <Link to="/" className="mt-6 inline-flex px-5 py-3 rounded-xl bg-brand-dark text-white font-semibold">Volver al inicio</Link>
          </section>
        ) : (
          <>
            <div className="mt-4 space-y-3 text-gray-600 leading-relaxed">
              {t.intro.map((p) => <p key={p}>{p}</p>)}
            </div>

            <form onSubmit={enviar} className="mt-8 space-y-5" noValidate>
              <div>
                <label htmlFor="b-nombre" className="block text-sm font-semibold text-gray-800 mb-1.5">Nombre y apellido</label>
                <input id="b-nombre" className={campo} value={nombre} onChange={(e) => setNombre(e.target.value)} autoComplete="name" maxLength={80} />
              </div>
              <div>
                <label htmlFor="b-wa" className="block text-sm font-semibold text-gray-800 mb-1.5">WhatsApp</label>
                <input id="b-wa" className={campo} value={whatsapp} onChange={(e) => setWhatsapp(soloTelefono(e.target.value))} inputMode="tel" autoComplete="tel" placeholder="381 555-1234" maxLength={20} />
                <p className="mt-1.5 text-xs text-gray-500">El mismo que diste al pedir el catálogo. Lo usamos para confirmar que sos vos.</p>
              </div>
              <div>
                <label htmlFor="b-alias" className="block text-sm font-semibold text-gray-800 mb-1.5">Link de tu tienda</label>
                <div className="flex items-stretch rounded-xl border border-gray-300 focus-within:border-brand-dark focus-within:ring-2 focus-within:ring-brand-dark/15 overflow-hidden">
                  <span className="flex items-center pl-4 pr-1 text-[15px] text-gray-500 bg-gray-50 whitespace-nowrap">tucuoficios.net.ar/tienda/</span>
                  <input id="b-alias" className="min-w-0 flex-1 px-2 py-3 text-[15px] focus:outline-none" value={alias}
                    onChange={(e) => setAlias(e.target.value.toLowerCase().replace(/^.*\/tienda\//, '').replace(/\s/g, ''))}
                    autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={60} />
                </div>
              </div>
              <div>
                <label htmlFor="b-motivo" className="block text-sm font-semibold text-gray-800 mb-1.5">
                  Comentario <span className="font-normal text-gray-500">(opcional)</span>
                </label>
                <textarea id="b-motivo" className={`${campo} resize-none`} rows={3} value={motivo} onChange={(e) => setMotivo(e.target.value)} maxLength={300} />
              </div>

              {error && <p role="alert" className="text-sm text-red-700">{error}</p>}

              <button type="submit" disabled={enviando}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-brand-dark text-white font-semibold disabled:opacity-60">
                {enviando && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                {t.boton}
              </button>
            </form>

            <p className="mt-10 text-sm text-gray-500 leading-relaxed">
              También podés pedirlo por WhatsApp al{' '}
              <a href={WA_OFICIAL} target="_blank" rel="noopener noreferrer" className="underline text-gray-900">381 321-7398</a>.{' '}
              {tipo === 'baja'
                ? <Link to="/arrepentimiento" className="underline text-gray-900">¿Contrataste hace menos de 10 días? Podés arrepentirte.</Link>
                : <Link to="/baja-catalogo" className="underline text-gray-900">¿Pasaron más de 10 días? Pedí la baja.</Link>}
            </p>
          </>
        )}
      </main>
    </div>
  );
}

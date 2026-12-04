import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, FileText, Heart, BarChart3, Clock, LogOut, HelpCircle, MessageCircleQuestion, Users } from 'lucide-react';

interface Props {
  nombre: string;
  email?: string;
  avatar?: string;
  isAdmin: boolean;
  mineCount: number;
  pendingCount: number;
  onMine: () => void;
  onSaved: () => void;
  onPending: () => void;
  onHowItWorks: () => void;
  onFaq: () => void;
  onSignOut: () => void;
}

/** Hook para menús desplegables: cierra al hacer clic afuera o con Escape. */
function useDesplegable() {
  const [abierto, setAbierto] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setAbierto(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setAbierto(false); };
    document.addEventListener('mousedown', fuera);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', fuera); document.removeEventListener('keydown', esc); };
  }, [abierto]);
  return { abierto, setAbierto, ref };
}

const item = 'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-gray-700 hover:bg-gray-100 hover:text-gray-900 text-left';

function Opcion({ icono, children, onClick, to, extra }: { icono: ReactNode; children: ReactNode; onClick?: () => void; to?: string; extra?: ReactNode }) {
  const contenido = (
    <>
      <span className="text-gray-400" aria-hidden="true">{icono}</span>
      <span className="flex-1">{children}</span>
      {extra}
    </>
  );
  return to ? (
    <Link to={to} role="menuitem" className={item} onClick={onClick}>{contenido}</Link>
  ) : (
    <button type="button" role="menuitem" className={item} onClick={onClick}>{contenido}</button>
  );
}

const cantidad = (n: number) => (n > 0 ? <span className="text-xs text-gray-500">{n}</span> : null);

/** Menú de la cuenta (al tocar la foto) — solo compu y tablet. */
export function MenuCuenta(p: Props) {
  const { abierto, setAbierto, ref } = useDesplegable();
  const cerrarY = (fn: () => void) => () => { setAbierto(false); fn(); };
  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={abierto}
        aria-label="Abrir el menú de tu cuenta"
        className="flex items-center gap-1.5 rounded-full p-0.5 pr-2 hover:bg-gray-100"
      >
        {p.avatar ? (
          <img src={p.avatar} alt="" referrerPolicy="no-referrer" className="w-8 h-8 rounded-full border border-gray-200" />
        ) : (
          <span className="w-8 h-8 rounded-full bg-brand-dark text-white text-sm font-semibold flex items-center justify-center">
            {p.nombre.charAt(0).toUpperCase()}
          </span>
        )}
        <ChevronDown className={`w-4 h-4 text-gray-500 transition-transform ${abierto ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {abierto && (
        <div role="menu" className="absolute right-0 mt-2 w-64 rounded-xl border border-gray-200 bg-white shadow-lg p-1.5 z-50">
          <div className="px-3 py-2.5 border-b border-gray-100 mb-1">
            <p className="text-sm font-semibold text-gray-900 truncate">{p.nombre}</p>
            {p.email && <p className="text-xs text-gray-500 truncate">{p.email}</p>}
          </div>
          <Opcion icono={<FileText className="w-4 h-4" />} onClick={cerrarY(p.onMine)} extra={cantidad(p.mineCount)}>Mis publicaciones</Opcion>
          <Opcion icono={<Heart className="w-4 h-4" />} onClick={cerrarY(p.onSaved)}>Guardados</Opcion>
          {p.isAdmin && (
            <>
              <Opcion icono={<Clock className="w-4 h-4" />} onClick={cerrarY(p.onPending)} extra={cantidad(p.pendingCount)}>Pendientes</Opcion>
              <Opcion icono={<BarChart3 className="w-4 h-4" />} to="/estadisticas" onClick={() => setAbierto(false)}>Estadísticas</Opcion>
            </>
          )}
          <div className="my-1 border-t border-gray-100" />
          <Opcion icono={<HelpCircle className="w-4 h-4" />} onClick={cerrarY(p.onHowItWorks)}>¿Cómo funciona?</Opcion>
          <Opcion icono={<MessageCircleQuestion className="w-4 h-4" />} onClick={cerrarY(p.onFaq)}>Preguntas frecuentes</Opcion>
          <Opcion icono={<Users className="w-4 h-4" />} to="/nosotros" onClick={() => setAbierto(false)}>Quiénes somos</Opcion>
          <div className="my-1 border-t border-gray-100" />
          <Opcion icono={<LogOut className="w-4 h-4" />} onClick={cerrarY(p.onSignOut)}>Cerrar sesión</Opcion>
        </div>
      )}
    </div>
  );
}

/** Menú "Ayuda" para quien todavía no inició sesión. */
export function MenuAyuda({ onHowItWorks, onFaq }: { onHowItWorks: () => void; onFaq: () => void }) {
  const { abierto, setAbierto, ref } = useDesplegable();
  const cerrarY = (fn: () => void) => () => { setAbierto(false); fn(); };
  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={abierto}
        className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-100"
      >
        Ayuda
        <ChevronDown className={`w-4 h-4 text-gray-500 transition-transform ${abierto ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {abierto && (
        <div role="menu" className="absolute right-0 mt-2 w-60 rounded-xl border border-gray-200 bg-white shadow-lg p-1.5 z-50">
          <Opcion icono={<HelpCircle className="w-4 h-4" />} onClick={cerrarY(onHowItWorks)}>¿Cómo funciona?</Opcion>
          <Opcion icono={<MessageCircleQuestion className="w-4 h-4" />} onClick={cerrarY(onFaq)}>Preguntas frecuentes</Opcion>
          <Opcion icono={<Users className="w-4 h-4" />} to="/nosotros" onClick={() => setAbierto(false)}>Quiénes somos</Opcion>
        </div>
      )}
    </div>
  );
}

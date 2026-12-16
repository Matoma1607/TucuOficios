import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageCircle, Pencil, Store } from 'lucide-react';
import { cambiarEstadoSolicitud, listarSolicitudes, type Solicitud } from '../services/catalogo';

const ESTADOS: { id: Solicitud['estado']; label: string }[] = [
  { id: 'pendiente', label: 'Pendiente' },
  { id: 'contactado', label: 'Contactado' },
  { id: 'activo', label: 'Activo' },
  { id: 'pausado', label: 'Pausado' },
  { id: 'rechazado', label: 'Rechazado' },
];

const COLOR: Record<Solicitud['estado'], string> = {
  pendiente: 'bg-orange-50 text-orange-800 border-orange-200',
  contactado: 'bg-blue-50 text-blue-800 border-blue-200',
  activo: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  pausado: 'bg-amber-50 text-amber-900 border-amber-200',
  rechazado: 'bg-gray-100 text-gray-600 border-gray-200',
};

const fecha = (iso: string) =>
  new Date(iso).toLocaleString('es-AR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/** Panel de admin: solicitudes de catálogo que llegan desde /catalogo. */
export default function SolicitudesCatalogo() {
  const [lista, setLista] = useState<Solicitud[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    // Si la tabla todavía no existe, el panel no muestra nada
    listarSolicitudes().then(setLista, () => setLista(null));
  }, []);

  const cambiar = async (s: Solicitud, estado: Solicitud['estado']) => {
    setError('');
    const antes = lista;
    setLista((l) => l?.map((x) => (x.id === s.id ? { ...x, estado } : x)) ?? l);
    try {
      await cambiarEstadoSolicitud(s.id, estado);
    } catch {
      setLista(antes);
      setError('No se pudo cambiar el estado. Probá de nuevo.');
    }
  };

  if (!lista) return null;

  return (
    <section className="mt-8" aria-labelledby="sol-cat">
      <h2 id="sol-cat" className="flex items-center gap-2 text-lg font-extrabold text-gray-900">
        <Store className="w-5 h-5" aria-hidden="true" /> Solicitudes de catálogo
        <span className="text-sm font-semibold text-gray-500">({lista.filter((s) => s.estado === 'pendiente').length} pendientes)</span>
      </h2>
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
      {lista.length === 0 ? (
        <p className="mt-3 text-sm text-gray-600">Todavía no llegó ninguna. El link para pasar es tucuoficios.net.ar/catalogo.</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {lista.map((s) => (
            <li key={s.id} className="bg-white rounded-xl border border-gray-200 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-bold text-gray-900">{s.emprendimiento}</p>
                  <p className="text-sm text-gray-600">{s.que_vende}</p>
                  <p className="mt-1.5 text-sm text-gray-800">
                    {s.nombre} · DNI/CUIT {s.documento} · {s.email}
                  </p>
                  <p className="text-sm text-gray-500">
                    /tienda/{s.alias}
                    {s.instagram && <> · @{s.instagram}</>}
                    {s.en_directorio && <> · también en el directorio</>}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    Aceptó condiciones v{s.condiciones_version} el {fecha(s.acepto_en)}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {(s.estado === 'activo' || s.estado === 'pausado') && (
                    <Link to={`/mi-tienda?alias=${s.alias}`}
                      className="h-10 px-3 inline-flex items-center gap-1.5 rounded-lg border border-gray-300 hover:bg-gray-50 text-sm font-semibold text-gray-800">
                      <Pencil className="w-4 h-4" aria-hidden="true" /> Editar tienda
                    </Link>
                  )}
                  <a href={`https://wa.me/${s.whatsapp}`} target="_blank" rel="noopener noreferrer"
                    className="h-10 px-3 inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold">
                    <MessageCircle className="w-4 h-4" aria-hidden="true" /> WhatsApp
                  </a>
                  <select
                    aria-label={`Estado de ${s.emprendimiento}`}
                    value={s.estado}
                    onChange={(e) => cambiar(s, e.target.value as Solicitud['estado'])}
                    className={`h-10 rounded-lg border px-2 text-sm font-semibold ${COLOR[s.estado]}`}
                  >
                    {ESTADOS.map((e) => <option key={e.id} value={e.id}>{e.label}</option>)}
                  </select>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

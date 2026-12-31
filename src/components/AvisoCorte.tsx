import { ChevronDown, Phone } from 'lucide-react';
import IconoWhatsApp from './IconoWhatsApp';

/**
 * Antes de llamar a alguien: ¿es un corte de la zona o es algo de tu casa?
 * Los números salen de fuentes oficiales, revisados el 31/12/2026:
 * EDET: edetsa.com (canales de contacto) · SAT: aguasdeltucuman.com.ar ·
 * Naturgy: comunicado por la fuga del 25/12/2026 (el 0800-888-1137 de sus manuales es de otra zona).
 */
const CORTES = {
  Electricidad: {
    pregunta: '¿Te quedaste sin luz?',
    texto: 'Fijate si tus vecinos tienen. Si ellos tampoco, parece un corte de la zona: avisale a EDET. Si ellos sí, puede ser algo de tu casa: escribile a un electricista.',
    empresa: 'EDET',
    telefono: '0810 777 1234',
    whatsapp: '381 330 4088',
  },
  'Plomería': {
    pregunta: '¿Te quedaste sin agua?',
    texto: 'Fijate si tus vecinos tienen. Si ellos tampoco, parece un corte de la zona: avisale a Aguas del Tucumán (SAT). Si ellos sí, puede ser algo de tu casa: escribile a un plomero.',
    empresa: 'la SAT',
    telefono: '0810 8888 728',
    whatsapp: '381 357 6428',
  },
} as const;

const GAS = { telefono: '0800 555 8800' };
const digitos = (s: string) => s.replace(/\D/g, '');
const boton = 'min-h-11 px-4 py-2 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2';

function Llamar({ a, telefono }: { a: string; telefono: string }) {
  return (
    <a href={`tel:${digitos(telefono)}`} className={`${boton} bg-brand-dark text-white hover:opacity-90`}>
      <Phone className="w-4 h-4 flex-none" aria-hidden="true" />
      <span>Llamar a {a}: <span className="whitespace-nowrap">{telefono}</span></span>
    </a>
  );
}

/** Rubros que tienen aviso */
export const conAvisoCorte = (rubro: string) => rubro in CORTES || rubro === 'Gasista Matriculado';

export default function AvisoCorte({ rubro }: { rubro: string }) {
  // Con el gas se muestra siempre abierto: es seguridad
  if (rubro === 'Gasista Matriculado') {
    return (
      <section aria-label="Si hay olor a gas" className="mt-4 max-w-2xl rounded-2xl bg-white border border-gray-200 p-4">
        <h2 className="font-bold text-gray-900">¿Hay olor a gas? Primero esto</h2>
        <p className="mt-1 text-sm text-gray-700">Salí al aire libre y llamá desde afuera. No prendas ni apagues luces, ni enciendas fuego. Atienden las 24 horas.</p>
        <div className="mt-3 flex flex-col sm:flex-row gap-2"><Llamar a="Naturgy" telefono={GAS.telefono} /></div>
      </section>
    );
  }
  const c = CORTES[rubro as keyof typeof CORTES];
  if (!c) return null;
  return (
    <details className="group mt-4 max-w-2xl rounded-2xl bg-white border border-gray-200">
      <summary className="cursor-pointer list-none flex items-center justify-between gap-3 px-4 min-h-12 py-2.5 [&::-webkit-details-marker]:hidden">
        <span className="text-gray-900"><span className="font-bold">{c.pregunta}</span> <span className="text-sm text-gray-600">Fijate esto antes</span></span>
        <ChevronDown className="w-5 h-5 flex-none text-gray-500 transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
      <div className="px-4 pb-4">
        <p className="text-sm text-gray-700">{c.texto}</p>
        <div className="mt-3 flex flex-col sm:flex-row gap-2">
          <Llamar a={c.empresa} telefono={c.telefono} />
          <a href={`https://wa.me/549${digitos(c.whatsapp)}`} target="_blank" rel="noopener noreferrer" className={`${boton} bg-white border border-gray-300 text-gray-900 hover:border-gray-900`}>
            <IconoWhatsApp className="w-4 h-4 flex-none text-emerald-700" aria-hidden="true" />
            <span>WhatsApp de {c.empresa}</span>
          </a>
        </div>
      </div>
    </details>
  );
}

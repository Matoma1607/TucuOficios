import { useEffect, type ReactNode } from 'react';
import { ArrowLeft, Mail, MessageCircle, Instagram, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import { TEXTO_POR_QUE_GRATIS } from './PorQueGratis';
import { INSTAGRAM_OFICIAL, INSTAGRAM_OFICIAL_URL } from '../lib/alias';
import CerrosTucuman from './CerrosTucuman';
import Logo from './Logo';

const WA_OFICIAL = 'https://wa.me/5493813217398';
const MAIL = 'contacto@tucuoficios.net.ar';

function Bloque({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold text-gray-900">{titulo}</h2>
      <div className="text-gray-600 leading-relaxed space-y-3">{children}</div>
    </section>
  );
}

export default function NosotrosPage() {
  useEffect(() => {
    document.title = 'Quiénes somos | TucuOficios';
    const meta = document.querySelector('meta[name="description"]');
    meta?.setAttribute(
      'content',
      'TucuOficios es una guía de oficios y servicios de Tucumán, hecha en Tucumán. Quién está atrás, cómo funciona y por qué es gratis.'
    );
  }, []);

  return (
    <div className="min-h-screen bg-white text-gray-900">
      <nav className="fixed top-0 w-full bg-white/80 backdrop-blur-md z-50 border-b border-gray-100">
        <div className="max-w-4xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/" className="group flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors">
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
            Volver
          </Link>
          <span className="text-lg font-extrabold tracking-tight text-gray-900" translate="no">
            <Logo />
          </span>
        </div>
      </nav>

      <main className="max-w-2xl mx-auto px-6 pt-32 pb-16">
        <header className="mb-14 space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-gray-100 rounded-full text-xs font-medium text-gray-600">
            <MapPin className="w-3 h-3" />
            Quiénes somos
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900 tracking-tight leading-tight">Hecho en Tucumán, para Tucumán.</h1>
          <p className="text-lg text-gray-500 leading-relaxed">
            TucuOficios es una guía de oficios, servicios y emprendimientos de la provincia. La idea es simple: que no tengas que andar
            preguntando en los grupos “¿alguien conoce un…?”.
          </p>
        </header>

        <div className="space-y-12">
          <Bloque titulo="Quién está atrás">
            <p>
              Soy Matías, de San Miguel de Tucumán. Trabajo en sistemas y estudio programación en la UTN. Armé TucuOficios porque
              encontrar a alguien de confianza casi siempre termina en preguntar en un grupo. Y al revés, mucha gente que trabaja muy bien no
              tiene dónde mostrarse.
            </p>
            <p>
              El sitio lo mantengo yo, y cada publicación la reviso a mano antes de que salga. Si ves algo raro, avisame y lo reviso.
            </p>
          </Bloque>

          <Bloque titulo="Cómo funciona">
            <p>
              <strong className="text-gray-900">Si buscás a alguien:</strong> elegís el oficio y tu zona, y le escribís directo por WhatsApp. Sin
              registrarte.
            </p>
            <p>
              <strong className="text-gray-900">Si ofrecés un servicio:</strong> te publicás con tu cuenta de Google, con fotos y zonas, y tenés tu
              propio link para compartir.
            </p>
          </Bloque>

          <Bloque titulo="Por qué es gratis">
            <p>{TEXTO_POR_QUE_GRATIS}</p>
          </Bloque>

          <Bloque titulo="Contacto">
            <ul className="space-y-3">
              <li>
                <a href={`mailto:${MAIL}`} className="inline-flex items-center gap-2 text-gray-900 underline underline-offset-4">
                  <Mail className="w-4 h-4 text-gray-400" aria-hidden="true" />
                  {MAIL}
                </a>
              </li>
              <li>
                <a href={WA_OFICIAL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-gray-900 underline underline-offset-4">
                  <MessageCircle className="w-4 h-4 text-gray-400" aria-hidden="true" />
                  WhatsApp de TucuOficios
                </a>
              </li>
              <li>
                <a href={INSTAGRAM_OFICIAL_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-gray-900 underline underline-offset-4">
                  <Instagram className="w-4 h-4 text-gray-400" aria-hidden="true" />
                  @{INSTAGRAM_OFICIAL}
                </a>
              </li>
            </ul>
          </Bloque>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Link to="/" className="inline-flex justify-center items-center px-5 py-3 rounded-xl bg-brand-dark text-white font-semibold">
              Buscar un profesional
            </Link>
            <Link to="/?publicar=1" className="inline-flex justify-center items-center px-5 py-3 rounded-xl bg-brand-strong text-brand-dark font-semibold">
              Publicar mi oficio
            </Link>
          </div>
        </div>
      </main>

      <CerrosTucuman className="h-[124px] sm:hidden" viewBox="445 4 880 196" />
      <CerrosTucuman className="hidden sm:block sm:h-auto sm:max-h-60" />
      <div className="relative h-10 bg-brand-dark" />
    </div>
  );
}

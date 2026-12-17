import { useEffect, type ReactNode } from 'react';
import { ArrowLeft, ScrollText } from 'lucide-react';
import { Link } from 'react-router-dom';
import Logo from './Logo';

const WA_OFICIAL = 'https://wa.me/5493813217398';

function Punto({ titulo, children, id }: { titulo: string; children: ReactNode; id?: string }) {
  return (
    <section id={id} className="space-y-3 scroll-mt-24">
      <h2 className="text-lg font-semibold text-gray-900">{titulo}</h2>
      <div className="text-gray-600 leading-relaxed space-y-3">{children}</div>
    </section>
  );
}

export default function TerminosPage() {
  useEffect(() => {
    document.title = 'Términos de uso | TucuOficios';
    // Si se llega con #que-no-se-puede-publicar, ir directo a esa sección
    if (window.location.hash) document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
  }, []);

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

      <main className="max-w-2xl mx-auto px-6 pt-32 pb-24">
        <header className="mb-14 space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-gray-100 rounded-full text-xs font-medium text-gray-600">
            <ScrollText className="w-3 h-3" />
            Términos de uso
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900 tracking-tight leading-tight">Reglas claras para usar TucuOficios.</h1>
          <p className="text-lg text-gray-500 leading-relaxed">
            Al usar el sitio o publicar, aceptás estos términos y la{' '}
            <Link to="/privacidad" className="underline text-gray-900">Política de privacidad</Link>.
          </p>
        </header>

        <div className="space-y-12">
          <Punto titulo="1. Qué es TucuOficios">
            <p>
              Un sitio donde personas de Tucumán publican los servicios u oficios que ofrecen o los productos que venden, para que otros los
              encuentren y les escriban directo por WhatsApp. Publicar en el directorio es gratis. No cobramos comisiones ni intervenimos en los
              acuerdos, los pagos ni los trabajos.
            </p>
            <p>
              Aparte, ofrecemos un servicio pago para emprendedores, el catálogo online, que se explica en el punto 9.
            </p>
          </Punto>

          <Punto titulo="2. Quién puede publicar">
            <ul className="space-y-2 list-disc list-inside">
              <li>Personas mayores de 18 años, con una cuenta de Google.</li>
              <li>Solo a tu nombre o al de tu negocio. No se puede publicar a nombre de otra persona sin su permiso.</li>
              <li>Hasta 5 publicaciones por cuenta, con hasta 5 fotos cada una.</li>
            </ul>
          </Punto>

          <Punto titulo="3. Qué no se puede publicar" id="que-no-se-puede-publicar">
            <ul className="space-y-2 list-disc list-inside">
              <li>Servicios o productos ilegales, peligrosos o que requieran una habilitación que no tenés.</li>
              <li>Datos falsos o engañosos: experiencia, matrículas, precios o trabajos que no son tuyos.</li>
              <li>Fotos de otras personas sin su permiso, o fotos que no sean de tus trabajos o productos.</li>
              <li>Contenido ofensivo, discriminatorio, sexual o violento.</li>
              <li>Spam, links a otros sitios o publicaciones repetidas.</li>
            </ul>
            <p>
              Además, TucuOficios es para oficios y servicios concretos, cuyo trabajo se pueda ver y recomendar. Por eso tampoco publicamos:
            </p>
            <ul className="space-y-2 list-disc list-inside">
              <li>Servicios esotéricos: tarot, videncia, amarres, limpiezas energéticas y similares.</li>
              <li>Préstamos, inversiones, criptomonedas o propuestas para “ganar plata desde tu casa”.</li>
              <li>Venta de medicamentos o de productos que prometen curar enfermedades.</li>
              <li>Apuestas, juegos de azar o armas.</li>
              <li>Publicaciones que no ofrecen un servicio real, como promocionar solo una página, una red social o un grupo.</li>
            </ul>
            <p>
              Podemos rechazar las publicaciones que no encajen con el objetivo del sitio. Si ofrecés otro servicio, podés publicarlo sin problema.
            </p>
          </Punto>

          <Punto titulo="4. Moderación">
            <p>
              Revisamos cada publicación antes de mostrarla y cada vez que se edita. Podemos rechazar, ocultar o borrar una publicación, o suspender
              una cuenta, si no cumple estos términos o si recibimos reclamos fundados. Si es posible, te avisamos por WhatsApp.
            </p>
          </Punto>

          <Punto titulo="5. Responsabilidad">
            <p>
              Cada persona es responsable de lo que publica y del servicio o producto que ofrece. Revisamos las publicaciones, pero no podemos
              garantizar la calidad, el precio ni el cumplimiento de los trabajos. Antes de contratar, consultá, pedí referencias y acordá las
              condiciones directamente.
            </p>
            <p>
              Si tenés un problema con alguien que encontraste acá, o ves una publicación que no cumple estas reglas, avisanos por{' '}
              <a href={WA_OFICIAL} target="_blank" rel="noopener noreferrer" className="underline text-gray-900">WhatsApp al 381 321-7398</a> y la revisamos.
            </p>
          </Punto>

          <Punto titulo="6. Lo que publicás">
            <p>
              Seguís siendo dueño o dueña de tus fotos y textos. Al publicarlos, nos permitís mostrarlos en el sitio y usarlos para difundirlo (por
              ejemplo en nuestro Instagram), siempre vinculados a tu publicación. Si no querés que usemos tu publicación en redes, avisanos.
            </p>
          </Punto>

          <Punto titulo="7. Recomendaciones">
            <p>
              Cualquier persona con cuenta de Google puede recomendar a un profesional que la atendió, una vez por publicación. Tiene que ser una
              experiencia real y propia: no se permiten recomendaciones a uno mismo, de familiares presentadas como clientes, a cambio de algo ni
              con insultos o datos de terceros. Las revisamos antes de publicarlas y podemos sacar las que no cumplan. El profesional puede
              responder una vez. Cualquiera puede reportar una recomendación desde la banderita.
            </p>
          </Punto>

          <Punto titulo="8. Pedidos de vecinos">
            <p>
              Cualquier persona puede dejar un pedido contando qué necesita, con su nombre, su zona y su WhatsApp. Lo revisamos antes de publicarlo
              y se ve durante 7 días en la sección Pedidos, con el primer nombre y la zona. El WhatsApp no se muestra en el sitio: solo lo ven las
              personas con cuenta que quieran ofrecer su servicio. Rigen las mismas reglas de "Qué no se puede publicar". Quien escribe a partir
              de un pedido tiene que hacerlo solo para ofrecer ese trabajo, nunca para otra cosa.
            </p>
          </Punto>

          <Punto titulo="9. Catálogo online (servicio pago)" id="catalogo">
            <p>
              Es lo único que se cobra en TucuOficios. Un emprendedor tiene su propia tienda en tucuoficios.net.ar/tienda/su-link, con sus
              productos, fotos y precios, y los pedidos le llegan por WhatsApp. El primer mes es gratis; después tiene un abono mensual, sin
              permanencia. El precio, los pagos y todo el detalle están en las{' '}
              <Link to="/catalogo#condiciones" className="underline text-gray-900">condiciones del catálogo</Link>, que se aceptan al pedirlo.
            </p>
            <ul className="space-y-2 list-disc list-inside">
              <li>
                Cada vendedor es responsable de sus productos, precios, fotos y entregas. TucuOficios no vende, no cobra las ventas, no cobra
                comisión y no responde por lo que se acuerde entre vendedor y comprador.
              </li>
              <li>Rigen las mismas reglas de "Qué no se puede publicar", y no se permiten productos falsificados.</li>
              <li>
                <b className="text-gray-800">Arrepentimiento:</b> dentro de los 10 días corridos desde el alta podés arrepentirte sin costo ni
                explicaciones desde el <Link to="/arrepentimiento" className="underline text-gray-900">botón de arrepentimiento</Link>.
              </li>
              <li>
                <b className="text-gray-800">Baja:</b> podés pedirla cuando quieras desde el{' '}
                <Link to="/baja-catalogo" className="underline text-gray-900">botón de baja</Link> o por WhatsApp, sin entrar a tu cuenta. En los
                dos casos te damos un número de gestión.
              </li>
            </ul>
          </Punto>

          <Punto titulo="10. Nombre y diseño del sitio">
            <p>
              El nombre TucuOficios, el logo y el diseño del sitio son de TucuOficios. No se pueden copiar ni usar para otros sitios, productos o
              publicidades sin permiso.
            </p>
          </Punto>

          <Punto titulo="11. Cambios">
            <p>
              El directorio es gratuito y puede cambiar, pausarse o dejar de funcionar. Si cambiamos estos términos de forma importante, lo avisamos en
              el sitio. Los cambios del catálogo se avisan como dicen sus condiciones. Se rigen por las leyes de la República Argentina.
            </p>
          </Punto>

          <Punto titulo="12. Contacto">
            <p>
              Para consultas, reclamos o pedir que bajemos una publicación, escribinos a{' '}
              <a href="mailto:contacto@tucuoficios.net.ar" className="underline text-gray-900">contacto@tucuoficios.net.ar</a> o por WhatsApp al{' '}
              <a href={WA_OFICIAL} target="_blank" rel="noopener noreferrer" className="underline text-gray-900">381 321-7398</a>.
            </p>
          </Punto>

          <div className="pt-8 border-t border-gray-100 flex flex-col sm:flex-row gap-6 sm:items-center justify-between">
            <Link to="/" className="inline-flex justify-center items-center px-5 py-3 rounded-xl bg-brand-dark text-white font-semibold hover:opacity-95">
              Volver al inicio
            </Link>
            <div className="text-xs text-gray-500">Última actualización: diciembre de 2026 · Tucumán, Argentina</div>
          </div>
        </div>
      </main>
    </div>
  );
}

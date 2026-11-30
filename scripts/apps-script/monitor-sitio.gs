/**
 * TucuOficios — aviso por Telegram si el sitio se cae
 *
 * Cada 5 minutos revisa que abran la página y la base de datos (Supabase).
 * Si fallan 2 veces seguidas (10 minutos), te avisa. Cuando vuelven, te avisa
 * de nuevo con cuánto tiempo estuvo caído. No avisa más de una vez por caída.
 *
 * Usa el mismo TELEGRAM_TOKEN y TELEGRAM_CHAT_ID que el aviso de mails.
 * Para activarlo: ejecutá "instalarMonitor" una vez.
 * Para probar el mensaje sin esperar una caída: ejecutá "probarAvisoMonitor".
 */

const MONITOR_SITIO = 'https://tucuoficios.net.ar/';
const MONITOR_SUPABASE = 'https://cexofafeqalojhlqzapv.supabase.co/rest/v1/jobs?select=id&limit=1';
// Clave pública del sitio (es la misma que usa cualquier visitante; no es secreta)
const MONITOR_CLAVE = 'sb_publishable_EH_25OCOsP3t-K87w2OkZA_5FNYQ6oy';

function chequearSitio() {
  const props = PropertiesService.getScriptProperties();
  const problemas = [];

  const sitio = probar_(MONITOR_SITIO, {});
  if (!sitio.ok || sitio.texto.indexOf('TucuOficios') === -1) {
    problemas.push('La página no abre (' + sitio.detalle + ')');
  }
  const base = probar_(MONITOR_SUPABASE, { apikey: MONITOR_CLAVE });
  if (!base.ok) problemas.push('La base de datos no responde (' + base.detalle + ')');

  const fallos = problemas.length ? Number(props.getProperty('MONITOR_FALLOS') || 0) + 1 : 0;
  const caido = props.getProperty('MONITOR_CAIDO_DESDE');

  if (problemas.length) {
    props.setProperty('MONITOR_FALLOS', String(fallos));
    if (fallos === 2 && !caido) {
      props.setProperty('MONITOR_CAIDO_DESDE', String(Date.now() - 5 * 60 * 1000));
      telegramMonitor_('🔴 <b>TucuOficios no responde</b>\n\n' + problemas.map(esc).join('\n') +
        '\n\nTe aviso cuando vuelva.');
    }
  } else {
    props.setProperty('MONITOR_FALLOS', '0');
    if (caido) {
      props.deleteProperty('MONITOR_CAIDO_DESDE');
      const min = Math.max(1, Math.round((Date.now() - Number(caido)) / 60000));
      telegramMonitor_('🟢 <b>TucuOficios volvió</b>\n\nEstuvo con problemas unos ' + min + ' minutos.');
    }
  }
}

function probar_(url, headers) {
  try {
    const r = UrlFetchApp.fetch(url, { headers: headers, muteHttpExceptions: true, followRedirects: true });
    const code = r.getResponseCode();
    return { ok: code >= 200 && code < 400, texto: r.getContentText().slice(0, 20000), detalle: 'código ' + code };
  } catch (e) {
    return { ok: false, texto: '', detalle: String(e.message || e).slice(0, 120) };
  }
}

function telegramMonitor_(texto) {
  const props = PropertiesService.getScriptProperties();
  const token = props.getProperty('TELEGRAM_TOKEN');
  const chatId = props.getProperty('TELEGRAM_CHAT_ID');
  if (!token || !chatId) throw new Error('Faltan TELEGRAM_TOKEN o TELEGRAM_CHAT_ID en las propiedades del script.');
  UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/sendMessage', {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify({ chat_id: chatId, text: texto, parse_mode: 'HTML', disable_web_page_preview: true }),
    muteHttpExceptions: true,
  });
}

function instalarMonitor() {
  ScriptApp.getProjectTriggers()
    .filter(function (t) { return t.getHandlerFunction() === 'chequearSitio'; })
    .forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('chequearSitio').timeBased().everyMinutes(5).create();
  chequearSitio();
}

function probarAvisoMonitor() {
  telegramMonitor_('🧪 Prueba del monitor de TucuOficios: si te llegó esto, los avisos de caída funcionan.');
}

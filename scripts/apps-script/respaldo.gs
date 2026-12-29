/**
 * TucuOficios — copia de seguridad semanal en Google Drive
 *
 * Cada domingo de madrugada guarda en la carpeta "TucuOficios - copias de seguridad":
 *   - datos/: un archivo con todas las publicaciones, catálogos, estadísticas y registros
 *     (se guardan las últimas 12 semanas; las más viejas van a la papelera de Drive)
 *   - fotos/: copia de cada foto del sitio (solo baja las nuevas)
 *   - fotos-catalogos/: lo mismo, con las fotos de los catálogos
 * Si algo falla, te avisa por Telegram.
 *
 * La clave del respaldo se genera sola y queda en las propiedades del script
 * (RESPALDO_CLAVE). En Supabase solo se guarda su huella, no la clave.
 *
 * Para activarlo: ejecutá "instalarRespaldo" una vez (y aceptá el permiso de Drive).
 * Para hacer una copia ya: ejecutá "hacerRespaldo".
 */

const RESPALDO_CARPETA = 'TucuOficios - copias de seguridad';
const RESPALDO_SEMANAS = 12;
const RESPALDO_RPC = 'https://cexofafeqalojhlqzapv.supabase.co/rest/v1/rpc/respaldo_datos';
const RESPALDO_FOTOS = 'https://cexofafeqalojhlqzapv.supabase.co/storage/v1/object/public/';

function instalarRespaldo() {
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('RESPALDO_CLAVE')) {
    const clave = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
    props.setProperty('RESPALDO_CLAVE', clave);
  }
  // Crea la carpeta (y pide el permiso de Drive la primera vez)
  carpeta_(DriveApp.getRootFolder(), RESPALDO_CARPETA);

  ScriptApp.getProjectTriggers()
    .filter(function (t) { return t.getHandlerFunction() === 'hacerRespaldo'; })
    .forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('hacerRespaldo').timeBased().onWeekDay(ScriptApp.WeekDay.SUNDAY).atHour(4).create();

  // La huella es lo único que va a Supabase (no sirve para sacar la clave)
  Logger.log('HUELLA_RESPALDO=' + huella_(props.getProperty('RESPALDO_CLAVE')));
}

function hacerRespaldo() {
  try {
    const clave = PropertiesService.getScriptProperties().getProperty('RESPALDO_CLAVE');
    if (!clave) throw new Error('Falta ejecutar instalarRespaldo');

    const r = UrlFetchApp.fetch(RESPALDO_RPC, {
      method: 'post',
      contentType: 'application/json',
      headers: { apikey: MONITOR_CLAVE },
      payload: JSON.stringify({ p_clave: clave }),
      muteHttpExceptions: true,
    });
    if (r.getResponseCode() !== 200) throw new Error('Supabase respondió ' + r.getResponseCode() + ': ' + r.getContentText().slice(0, 150));
    const datos = JSON.parse(r.getContentText());

    const raiz = carpeta_(DriveApp.getRootFolder(), RESPALDO_CARPETA);
    const carpetaDatos = carpeta_(raiz, 'datos');

    // Datos de esta semana
    const hoy = Utilities.formatDate(new Date(), 'America/Argentina/Buenos_Aires', 'yyyy-MM-dd');
    const nombre = 'tucuoficios-' + hoy + '.json';
    const viejos = carpetaDatos.getFilesByName(nombre);
    while (viejos.hasNext()) viejos.next().setTrashed(true);
    carpetaDatos.createFile(nombre, JSON.stringify(datos), 'application/json');

    // Se guardan las últimas semanas; las anteriores van a la papelera de Drive
    const archivos = [];
    const it = carpetaDatos.getFiles();
    while (it.hasNext()) archivos.push(it.next());
    archivos.sort(function (a, b) { return b.getName() < a.getName() ? -1 : 1; });
    archivos.slice(RESPALDO_SEMANAS).forEach(function (f) { f.setTrashed(true); });

    // Fotos: solo las que todavía no están en Drive
    const fallidas = [];
    const nuevas = guardarFotos_(carpeta_(raiz, 'fotos'), 'job-images', datos.fotos || [], fallidas)
      + guardarFotos_(carpeta_(raiz, 'fotos-catalogos'), 'tiendas', datos.fotos_tiendas || [], fallidas);

    const resumen = (datos.jobs || []).length + ' publicaciones, ' + (datos.tiendas || []).length + ' catálogos, '
      + ((datos.fotos || []).length + (datos.fotos_tiendas || []).length) + ' fotos (' + nuevas + ' nuevas)';
    PropertiesService.getScriptProperties().setProperty('RESPALDO_ULTIMO', hoy + ' · ' + resumen);
    if (fallidas.length) {
      telegramMonitor_('⚠️ <b>Copia de seguridad hecha, pero ' + fallidas.length + ' fotos no se pudieron bajar</b>\n\n' + esc(resumen));
    }
    Logger.log('Copia lista: ' + resumen);
    return resumen;
  } catch (e) {
    telegramMonitor_('⚠️ <b>Falló la copia de seguridad de TucuOficios</b>\n\n' + esc(String(e.message || e).slice(0, 300)));
    throw e;
  }
}

/** Baja las fotos que falten de una carpeta del sitio. Devuelve cuántas guardó y anota las que no pudo bajar. */
function guardarFotos_(carpeta, origen, fotos, fallidas) {
  const ya = {};
  const it = carpeta.getFiles();
  while (it.hasNext()) ya[it.next().getName()] = true;
  let nuevas = 0;
  fotos.forEach(function (f) {
    const enDrive = f.nombre.replace(/\//g, '__');
    if (ya[enDrive]) return;
    const foto = UrlFetchApp.fetch(RESPALDO_FOTOS + origen + '/' + f.nombre.split('/').map(encodeURIComponent).join('/'), { muteHttpExceptions: true });
    if (foto.getResponseCode() !== 200) { fallidas.push(origen + '/' + f.nombre); return; }
    carpeta.createFile(foto.getBlob().setName(enDrive));
    nuevas++;
  });
  return nuevas;
}

function carpeta_(padre, nombre) {
  const it = padre.getFoldersByName(nombre);
  return it.hasNext() ? it.next() : padre.createFolder(nombre);
}

function huella_(texto) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, texto, Utilities.Charset.UTF_8)
    .map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2); })
    .join('');
}

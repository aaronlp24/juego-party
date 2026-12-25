// =============================================================
//  PANTALLA SIEMPRE ENCENDIDA
//  Mientras hay gente jugando, le pedimos al navegador que no salte el
//  salvapantallas ni se apague la pantalla (se llama "Wake Lock").
//
//  Solo funciona en http://localhost o con https:// (como el servidor de Jan).
//  Si se abre la tele con http://192.168…, el navegador no deja y no pasa nada.
// =============================================================

let queremos = false;   // ¿tiene que estar encendida?
let permiso = null;     // lo que nos da el navegador mientras la mantiene encendida
let pidiendo = false;

// La llama main.js cada vez que entra o sale alguien
export function mantenerEncendida(si) {
  queremos = si;
  if (si) pedir();
  else permiso?.release().catch(() => {});
}

async function pedir() {
  if (!queremos || permiso || pidiendo || !navigator.wakeLock || document.visibilityState !== 'visible') return;
  pidiendo = true;
  try {
    const nuevo = await navigator.wakeLock.request('screen');
    permiso = nuevo;
    nuevo.addEventListener('release', () => {
      permiso = null;
      pedir(); // si todavía hace falta (p. ej. alguien ha salido y ha vuelto enseguida)
    });
    if (!queremos) nuevo.release().catch(() => {}); // se han ido todos mientras lo pedíamos
  } catch {
    // El navegador ha dicho que no (p. ej. poca batería): se vuelve a probar más abajo
  }
  pidiendo = false;
}

// Al cambiar de pestaña el navegador nos lo quita: lo pedimos otra vez al volver.
document.addEventListener('visibilitychange', pedir);
// Y por si alguna vez dice que no, lo volvemos a intentar cada medio minuto y al tocar algo.
document.addEventListener('pointerdown', pedir);
setInterval(pedir, 30000);

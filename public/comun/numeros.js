// =============================================================
//  NÚMEROS ESCRITOS A LA ESPAÑOLA (compartido entre el móvil y la tele)
//    leerNumero('1.200,50')  → 1200.5     (null si no es un número)
//    escribirNumero(1200.5)  → '1.200,5'
// =============================================================

export function leerNumero(texto) {
  let t = String(texto).replace(/[^\d.,]/g, '');
  if (!/\d/.test(t)) return null;
  if (t.includes(',') && t.includes('.')) {
    // Hay de los dos: el último separa los decimales
    const decimal = t.lastIndexOf(',') > t.lastIndexOf('.') ? ',' : '.';
    t = t.replaceAll(decimal === ',' ? '.' : ',', '');
  } else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replaceAll('.', '');   // 12.000 = doce mil
  const numero = Number(t.replace(',', '.'));
  return Number.isFinite(numero) ? numero : null;
}

export function escribirNumero(numero) {
  const [entero, decimales = ''] = String(Math.round(numero * 100) / 100).split('.');
  return entero.replace(/\B(?=(\d{3})+$)/g, '.') + (decimales && ',' + decimales);
}

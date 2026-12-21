// =============================================================
//  EQUIPOS (para el modo por equipos)
//  Aquí están los equipos posibles (máximo 4) y cómo repartir
//  a los jugadores entre ellos.
// =============================================================

// Equipos posibles. Los minijuegos reciben id, nombre, emoji y color.
export const EQUIPOS = [
  { id: 'e1', nombre: 'Equipo Rojo', emoji: '🔴', color: '#ff4757' },
  { id: 'e2', nombre: 'Equipo Azul', emoji: '🔵', color: '#3b82f6' },
  { id: 'e3', nombre: 'Equipo Verde', emoji: '🟢', color: '#2ed573' },
  { id: 'e4', nombre: 'Equipo Amarillo', emoji: '🟡', color: '#ffd32a' },
];

// Crea los equipos de una partida, vacíos y con 0 puntos.
// Cada equipo: { id, nombre, emoji, color, ids: Set de ids de jugadores, puntos }
export function crearEquipos(cuantos) {
  return EQUIPOS.slice(0, cuantos).map((e) => ({ ...e, ids: new Set(), puntos: 0 }));
}

// ¿En qué equipo está este jugador? (o null)
export function equipoDe(equipos, idJugador) {
  if (!equipos) return null;
  return equipos.find((e) => e.ids.has(idJugador)) || null;
}

// Mete a un jugador en un equipo (y lo saca del que estuviera)
export function moverAEquipo(equipos, idJugador, equipo) {
  for (const e of equipos) e.ids.delete(idJugador);
  equipo.ids.add(idJugador);
}

// Reparte a los jugadores al azar, lo más igualado posible
// (si son 5 en 2 equipos: uno de 3 y otro de 2).
export function repartirAlAzar(equipos, idsJugadores) {
  for (const e of equipos) e.ids.clear();
  const mezclados = [...idsJugadores];
  for (let i = mezclados.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [mezclados[i], mezclados[j]] = [mezclados[j], mezclados[i]];
  }
  // Empezamos por un equipo al azar para que el "equipo grande" no sea siempre el rojo
  const inicio = Math.floor(Math.random() * equipos.length);
  mezclados.forEach((id, i) => equipos[(inicio + i) % equipos.length].ids.add(id));
}

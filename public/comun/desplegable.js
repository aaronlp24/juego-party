// ============================================================
//  Desplegable con el estilo del juego (en vez de <select>)
// ============================================================
// La lista que abre un <select> la pinta el navegador y no se puede
// poner bonita. Esto hace lo mismo, pero la lista es nuestra.
// Sus estilos están en /comun/estilos/desplegable.css (añade el <link>).
//
// Cómo se usa:
//   <div class="desplegable" id="mi-desplegable"></div>
//
//   import { crearDesplegable } from '/comun/desplegable.js';
//   const d = crearDesplegable(document.getElementById('mi-desplegable'), {
//     nombre: 'Minijuego',                 // para lectores de pantalla
//     alCambiar: (valor) => { ... },       // cuando el jugador elige otra opción
//   });
//   d.poner([{ valor: 'a', texto: 'Opción A' }, …], 'a');   // opciones y la elegida
//   d.valor;            // la elegida ahora
//   d.valor = 'b';      // elegir otra desde el código (no llama a alCambiar)
//
// Cada opción: { valor, texto, num?, icono?, extra? }
//   num    → texto corto delante, en negrita (p. ej. "#012")
//   icono  → dirección de una imagen pequeña delante
//   extra  → texto corto al final (p. ej. "🖼️")
// Todos los textos se ponen con textContent (pueden venir de jugadores).
//
// Se abre hacia arriba solo si abajo no cabe. Teclado: ↑ ↓, Enter y Esc.
// Pinchar fuera lo cierra.

function trozo(clase, texto) {
  const s = document.createElement('span');
  s.className = clase;
  s.textContent = texto;
  return s;
}

// Lo que se ve de una opción (en el botón y en la lista)
function partes(opcion) {
  const lista = [];
  if (opcion.icono) {
    const img = document.createElement('img');
    img.className = 'icono';
    img.src = opcion.icono;
    img.alt = '';
    lista.push(img);
  }
  if (opcion.num) lista.push(trozo('num', opcion.num));
  lista.push(trozo('txt', opcion.texto));
  if (opcion.extra) lista.push(trozo('extra', opcion.extra));
  return lista;
}

export function crearDesplegable(raiz, { nombre = '', alCambiar = () => {} } = {}) {
  raiz.classList.add('desplegable');

  const boton = document.createElement('button');
  boton.type = 'button';
  boton.className = 'desplegable-boton';
  boton.setAttribute('aria-haspopup', 'listbox');
  boton.setAttribute('aria-expanded', 'false');
  if (nombre) boton.setAttribute('aria-label', nombre);

  const menu = document.createElement('ul');
  menu.className = 'desplegable-menu';
  menu.setAttribute('role', 'listbox');
  menu.hidden = true;

  raiz.replaceChildren(boton, menu);

  let opciones = [];
  let valor = '';
  let activa = -1; // la iluminada (ratón o flechas)

  function pintarBoton() {
    const elegida = opciones.find((o) => o.valor === valor);
    boton.replaceChildren(...(elegida ? partes(elegida) : [trozo('txt', '—')]), trozo('flecha', '▾'));
    boton.disabled = opciones.length === 0;
  }

  // Ilumina una opción y la deja a la vista (moviendo solo la lista)
  function iluminar(i, centrar = false) {
    activa = i;
    [...menu.children].forEach((li, j) => li.classList.toggle('activa', j === i));
    const li = menu.children[i];
    if (!li) return;
    if (centrar) menu.scrollTop = li.offsetTop - menu.clientHeight / 2 + li.offsetHeight / 2;
    else if (li.offsetTop < menu.scrollTop) menu.scrollTop = li.offsetTop;
    else if (li.offsetTop + li.offsetHeight > menu.scrollTop + menu.clientHeight) {
      menu.scrollTop = li.offsetTop + li.offsetHeight - menu.clientHeight;
    }
  }

  function abrir() {
    menu.replaceChildren(...opciones.map((o, i) => {
      const li = document.createElement('li');
      li.className = 'desplegable-opcion';
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', String(o.valor === valor));
      li.append(...partes(o));
      li.addEventListener('click', () => escoger(o.valor));
      li.addEventListener('pointermove', () => { if (activa !== i) iluminar(i); });
      return li;
    }));
    // Primero hacia abajo; si no cabe y arriba hay más sitio, hacia arriba
    raiz.classList.remove('hacia-arriba');
    menu.hidden = false;
    const caja = raiz.getBoundingClientRect();
    const altoMenu = menu.offsetHeight;
    if (caja.bottom + altoMenu + 12 > innerHeight && caja.top > innerHeight - caja.bottom) {
      raiz.classList.add('hacia-arriba');
    }
    boton.setAttribute('aria-expanded', 'true');
    iluminar(opciones.findIndex((o) => o.valor === valor), true); // la elegida, en medio
  }

  function cerrar() {
    menu.hidden = true;
    boton.setAttribute('aria-expanded', 'false');
  }

  function escoger(v) {
    cerrar();
    boton.focus();
    if (v === valor) return;
    valor = v;
    pintarBoton();
    alCambiar(v);
  }

  boton.addEventListener('click', () => (menu.hidden ? abrir() : cerrar()));

  boton.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (menu.hidden) { abrir(); return; }
      const paso = e.key === 'ArrowDown' ? 1 : -1;
      iluminar(Math.max(0, Math.min(opciones.length - 1, activa + paso)));
    } else if (e.key === 'Enter' && !menu.hidden) {
      e.preventDefault();
      if (opciones[activa]) escoger(opciones[activa].valor);
    } else if (e.key === 'Escape' && !menu.hidden) {
      e.stopPropagation(); // que Esc no haga nada más (p. ej. salir de un minijuego)
      cerrar();
    }
  });

  // Pinchar fuera lo cierra
  document.addEventListener('pointerdown', (e) => {
    if (!raiz.contains(e.target)) cerrar();
  });

  pintarBoton();

  return {
    poner(nuevas, elegida) {
      opciones = nuevas;
      valor = elegida ?? nuevas[0]?.valor ?? '';
      pintarBoton();
      if (!menu.hidden) abrir();
    },
    get valor() { return valor; },
    set valor(v) { valor = v; pintarBoton(); },
  };
}

// =============================================================
//  MANDO "texto"
//  Opciones:
//    pantalla.titulo      (opcional) pregunta o instrucción
//    pantalla.placeholder (opcional) texto gris de ejemplo
//    pantalla.maxLongitud (por defecto 80)
//  Envía: { accion: 'texto', valor }
// =============================================================

export default function (contenedor, pantalla, enviar) {
  const maxLongitud = Number(pantalla.maxLongitud) > 0 ? Number(pantalla.maxLongitud) : 80;

  const caja = document.createElement('div');
  caja.className = 'mando-texto';

  if (pantalla.titulo) {
    const titulo = document.createElement('h2');
    titulo.className = 'mando-titulo';
    titulo.textContent = pantalla.titulo;
    caja.append(titulo);
  }

  const form = document.createElement('form');
  form.className = 'form-texto';
  form.autocomplete = 'off';

  // OJO: font-size >= 18px en el CSS para que el iPhone no haga zoom.
  const area = document.createElement('textarea');
  area.className = 'area-texto';
  area.maxLength = maxLongitud;
  area.rows = 3;
  area.placeholder = pantalla.placeholder || 'Escribe aquí…';

  // Contador de letras: "0/80"
  const contador = document.createElement('div');
  contador.className = 'contador-texto';
  const actualizarContador = () => {
    contador.textContent = area.value.length + '/' + maxLongitud;
  };
  actualizarContador();
  area.addEventListener('input', actualizarContador);

  const botonEnviar = document.createElement('button');
  botonEnviar.type = 'submit';
  botonEnviar.className = 'boton-grande';
  botonEnviar.textContent = 'Enviar';

  form.append(area, contador, botonEnviar);
  caja.append(form);
  contenedor.append(caja);

  // Al enviar (botón o tecla Intro)
  form.addEventListener('submit', (evento) => {
    evento.preventDefault();
    const valor = area.value.trim().slice(0, maxLongitud);
    if (!valor) {
      // No mandamos respuestas vacías
      area.focus();
      area.classList.remove('temblor');
      void area.offsetWidth; // reinicia la animación
      area.classList.add('temblor');
      return;
    }

    enviar({ accion: 'texto', valor });
    area.blur(); // esconde el teclado

    // Cambiamos el formulario por el mensaje de enviado
    const hecho = document.createElement('p');
    hecho.className = 'texto-enviado';
    hecho.textContent = '✅ ¡Enviado!';
    form.replaceWith(hecho);
  });

  // Intro envía (Mayús + Intro haría salto de línea, pero no hace falta)
  area.addEventListener('keydown', (evento) => {
    if (evento.key === 'Enter' && !evento.shiftKey) {
      evento.preventDefault();
      form.requestSubmit();
    }
  });

  return {
    destruir() {
      area.blur(); // por si el teclado seguía abierto
    },
  };
}

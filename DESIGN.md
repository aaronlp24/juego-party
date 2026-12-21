---
name: Juego Party
description: Juego party de chuches para la tele y los móviles; cada pantalla es un envoltorio de golosina.
colors:
  frambuesa: "#d81b5c"
  frambuesa-oscura: "#a8104a"
  nata: "#fff8e6"
  regaliz: "#4a0824"
  regaliz-noche: "#26040f"
  limon: "#ffcf1f"
  limon-sombra: "#b88400"
  menta: "#2fd0c8"
  acido: "#b6f03c"
  rosita: "#f7bdd0"
  borde-regaliz: "#6e1a3e"
  azucar: "#ffffff"
typography:
  display:
    fontFamily: "'Bagel Fat One', 'Baloo 2', system-ui, sans-serif"
    fontSize: "10vh"
    fontWeight: 400
    lineHeight: 1
  codigo:
    fontFamily: "'Bagel Fat One', 'Baloo 2', system-ui, sans-serif"
    fontSize: "16vh"
    fontWeight: 400
    lineHeight: 1.1
    letterSpacing: "0.08em"
  cuenta:
    fontFamily: "'Bagel Fat One', 'Baloo 2', system-ui, sans-serif"
    fontSize: "22vh"
    fontWeight: 400
    lineHeight: 1
  headline:
    fontFamily: "'Bagel Fat One', 'Baloo 2', system-ui, sans-serif"
    fontSize: "8vh"
    fontWeight: 400
    lineHeight: 1.05
  title:
    fontFamily: "'Bagel Fat One', 'Baloo 2', system-ui, sans-serif"
    fontSize: "4.4vh"
    fontWeight: 400
    lineHeight: 1.05
  body-large:
    fontFamily: "'Baloo 2', ui-rounded, system-ui, sans-serif"
    fontSize: "4.6vh"
    fontWeight: 700
    lineHeight: 1.2
  body:
    fontFamily: "'Baloo 2', ui-rounded, system-ui, sans-serif"
    fontSize: "2.6vh"
    fontWeight: 700
    lineHeight: 1.2
    fontFeature: "'tnum'"
  label:
    fontFamily: "'Baloo 2', ui-rounded, system-ui, sans-serif"
    fontSize: "2.8vh"
    fontWeight: 800
    lineHeight: 1.2
  phone-display:
    fontFamily: "'Bagel Fat One', 'Baloo 2', system-ui, sans-serif"
    fontSize: "clamp(2.4rem, 12vw, 3.6rem)"
    fontWeight: 400
    lineHeight: 1
  phone-button:
    fontFamily: "'Baloo 2', ui-rounded, system-ui, sans-serif"
    fontSize: "clamp(1.4rem, 7vw, 2.6rem)"
    fontWeight: 800
    lineHeight: 1.1
rounded:
  pill: "999px"
  bloque: "2.5vh"
  ficha: "2vh"
  campo-movil: "14px"
  boton-movil: "18px"
  opcion-movil: "22px"
  accion-movil: "24px"
spacing:
  diente: "2vh"
  hueco-fase: "2.5vh"
  margen-fase: "4vh 4vw"
  columnas: "3vw"
  hueco-movil: "12px"
components:
  button-primary:
    backgroundColor: "{colors.limon}"
    textColor: "{colors.regaliz}"
    typography: "{typography.title}"
    rounded: "{rounded.pill}"
    padding: "1.4vh 6vh 1.8vh"
  button-secondary:
    backgroundColor: "{colors.nata}"
    textColor: "{colors.regaliz}"
    rounded: "{rounded.pill}"
    padding: "1.2vh 3.5vh"
  button-small:
    backgroundColor: "{colors.menta}"
    textColor: "{colors.regaliz}"
    rounded: "{rounded.pill}"
    padding: "0.8vh 2.5vh"
  wrapper-panel:
    backgroundColor: "{colors.nata}"
    textColor: "{colors.regaliz}"
    padding: "4.5vh 3vw"
  player-pill:
    backgroundColor: "{colors.azucar}"
    textColor: "{colors.regaliz}"
    rounded: "{rounded.pill}"
    padding: "1vh 2vh 1vh 1.2vh"
  hud-tag:
    backgroundColor: "{colors.nata}"
    textColor: "{colors.regaliz}"
    rounded: "{rounded.pill}"
    padding: "0.6vh 2.4vh"
  hud-tag-urgent:
    backgroundColor: "{colors.acido}"
    textColor: "{colors.regaliz}"
  dark-tag:
    backgroundColor: "{colors.regaliz}"
    textColor: "{colors.nata}"
    rounded: "{rounded.pill}"
    padding: "0.6vh 2.5vh"
  segment:
    textColor: "{colors.regaliz}"
    rounded: "{rounded.pill}"
    padding: "0.8vh 2.5vh"
  segment-selected:
    backgroundColor: "{colors.frambuesa}"
    textColor: "{colors.nata}"
  phone-button:
    rounded: "{rounded.boton-movil}"
    padding: "16px"
    height: "72px"
  phone-option:
    rounded: "{rounded.opcion-movil}"
    typography: "{typography.phone-button}"
    padding: "10px"
---

# Design System: Juego Party

## Overview

**Creative North Star: "La bolsa de chuches del kiosko"**

Juego Party es la bolsa de golosinas del kiosko de la esquina que llevas a casa de un amigo. Cada superficie es un envoltorio impreso: fondo frambuesa con rayas diagonales de azúcar, paneles color nata con el cierre sellado en zigzag arriba y abajo, tinta de regaliz para leer y un título con la segunda tinta "mal impresa" en menta. Cada jugador es una chuche redonda y brillante de su color.

Se lee desde el sofá antes que nada: letras gordas medidas en `vh`, mucho contraste y nada de texto fino. Mientras se juega un minijuego, el kiosko se apaga a un fondo liso de regaliz oscuro y el shell se reduce a etiquetitas de nata arriba, para que mande el juego. El móvil es un único envoltorio del color del jugador: cabecera con zigzag y botones enormes con brillo de chuche.

Rechaza el aspecto por defecto de los juegos party: degradados de cielo nocturno morado, tarjetas de cristal y brillos neón. También todo lo que parezca serio o corporativo.

**Key Characteristics:**
- Fondo frambuesa con rayas de azúcar a -55° y puntitos; liso y oscuro solo durante JUGANDO.
- Paneles nata recortados con dientes de zigzag (máscara `conic-gradient`, diente de 2vh).
- Títulos en Bagel Fat One con doble tinta desplazada (menta + regaliz).
- Todo número con cifras tabulares.
- Estados como marcas impresas: contorno sin tinta = desactivado, contorno a rayas + gris = desconectado.

## Colors

Una golosina: un rosa frambuesa saturado de fondo, crema de envoltorio, tinta de regaliz y tres tintas de acento con trabajo fijo.

### Primary
- **Frambuesa** (#d81b5c): el fondo de todo (tele y pantalla de entrar del móvil), el código de sala, el segmento elegido y el contador de jugadores.
- **Frambuesa oscura** (#a8104a): etiquetas y totales en rosa encima de nata.

### Secondary
- **Limón** (#ffcf1f): solo el botón principal (¡Empezar!, Siguiente, Listo, Entrar); también decora la piruleta de carga. Su borde inferior es **Limón sombra** (#b88400).
- **Menta** (#2fd0c8): la segunda tinta desplazada de los títulos y del código de sala; fondo del botón pequeño.

### Tertiary
- **Ácido** (#b6f03c): solo lo que acaba de cambiar: puntos ganados en esta ronda y los últimos segundos del HUD.

### Neutral
- **Nata** (#fff8e6): paneles-envoltorio, botones secundarios, etiquetas del HUD y texto claro sobre frambuesa o regaliz.
- **Regaliz** (#4a0824): la tinta para leer encima de nata, etiquetas oscuras, botón de sonido y paneles del móvil.
- **Regaliz noche** (#26040f): fondo liso durante un minijuego y fondo del mando del móvil.
- **Rosita** (#f7bdd0): texto secundario del móvil sobre regaliz.
- **Borde regaliz** (#6e1a3e): contorno de campos, joystick y botones desactivados del móvil.
- **Azúcar** (#ffffff): las chuches de jugador del lobby, el fondo del QR y los campos de texto de entrar.

Los 8 colores de jugador (`public/comun/colores.js`) no son tokens del tema: los inyecta JS como `--color`, `--mi-color` o fondo en línea, y el diseño debe funcionar con cualquiera de ellos.

### Named Rules
**The One Lemon Rule.** El limón es solo la acción principal de la pantalla. Si en una pantalla hay dos cosas amarillas que se pueden pulsar, una sobra.

**The Acid Means New Rule.** El ácido solo marca un cambio que acaba de pasar (puntos nuevos, segundos urgentes); nunca decora algo estable.

**The Player Owns Their Color Rule.** Los colores de jugador solo identifican jugadores o equipos (aro de la chuche, bloque del podio, cabecera del móvil, sello del equipo); el tema nunca los usa como acento propio.

## Typography

**Display Font:** Bagel Fat One (fallback Baloo 2, system-ui), autoalojada en `public/comun/fuentes/`. Letras gordas de golosina, solo para títulos, código de sala, cuenta atrás, nombres de minijuego, números del podio y el botón principal.
**Body Font:** Baloo 2 (400–800, variable), autoalojada. Redondita y amable; el cuerpo va en 700 y las etiquetas y botones en 800. Nunca por debajo de 600.

### Hierarchy
- **Cuenta** (Bagel 400, 22vh, lh 1): número de cuenta atrás de la intro, en nata con la doble tinta (menta + regaliz).
- **Código** (Bagel 400, 16vh, lh 1.1, tracking 0.08em): código de sala en frambuesa con sombra menta.
- **Display** (Bagel 400, 10vh, lh 1): título del juego; nombre del minijuego en la intro a 12vh.
- **Headline** (Bagel 400, 8vh, lh 1.05): títulos de fase (resultados, podio).
- **Title** (Bagel 400, 4.4–5vh): nombre de equipo, botón principal.
- **Body large** (Baloo 700, 4.6vh, lh 1.2): instrucciones de la intro en su envoltorio.
- **Body** (Baloo 700, 2.6vh base, filas 3.4–3.6vh): texto general, nombres, tablas.
- **Label** (Baloo 800, 2.8vh): etiquetas de panel en frambuesa oscura, encabezados de bloque.
- **Móvil**: títulos Bagel `clamp(2.4rem, 12vw, 3.6rem)`, botones de opción Baloo 800 `clamp(1.4rem, 7vw, 2.6rem)`, campos ≥ 1.4rem para que iOS no haga zoom.

### Named Rules
**The Misprint Rule.** Los títulos grandes en nata sobre frambuesa llevan la doble tinta (`0.45vh 0.45vh 0 menta, 0.9vh 0.9vh 0 regaliz`, o 3px/6px en el móvil). Es la firma del mundo: sombras sin difuminado, siempre en diagonal abajo-derecha, siempre menta y luego regaliz.

**The Tabular Rule.** Todos los números usan `font-variant-numeric: tabular-nums` para que marcadores y cuentas no bailen.

## Layout

La tele usa unidades `vh`/`vw` para que todo crezca con la pantalla. Cada fase ocupa la pantalla entera, en columna centrada con hueco de 2.5vh y margen de 4vh 4vw. El lobby son dos envoltorios en rejilla 1.2fr / 1fr (hueco 3vw, máx. 160vh) con los jugadores en dos columnas; la configuración es 1fr / 1.3fr (máx. 170vh) con columnas que hacen scroll y se difuminan abajo. Durante JUGANDO la fase no tiene margen y el HUD flota arriba en el centro sin capturar clics.

El móvil usa `px`/`rem` y `dvh`, respeta `safe-area-inset-*`, no hace scroll ni zoom, y reparte el hueco con `--hueco` (12px). Los botones de opción llenan la zona (2×2 con 4 opciones, si no una columna). En horizontal, joystick y dibujo pasan a dos columnas (mando a la izquierda, acción o herramientas a la derecha).

## Elevation & Depth

Profundidad de golosina, no de interfaz: grosores sólidos abajo y sombras suaves solo para separar del fondo.

**Shadow Vocabulary**
- **Grosor de botón** (`0 0.8vh 0 #b88400` en el principal; `0 0.5vh 0 rgba(74,8,36,0.35)` en el secundario): el canto del caramelo; al pulsar se reduce a 0.3vh.
- **Grosor interior del móvil** (`inset 0 -6px…-10px 0 rgba(0,0,0,0.25)`): base de los botones táctiles; baja a -2/-3px al pulsar.
- **Brillo de chuche** (`radial-gradient` blanco a 32% 28% y `inset -0.35vh -0.45vh 0 rgba(0,0,0,0.22)`): bolitas de jugador y palanca del joystick. En los botones del móvil, el `--brillo` es un degradado blanco arriba.
- **Separación** (`0 0.6vh 1.6vh rgba(0,0,0,0.35)` y variantes en regaliz noche): etiquetas del HUD, avisos y botón de sonido sobre el fondo.

**The Candy Edge Rule.** Los grosores sólidos son verticales (solo hacia abajo); el único desplazamiento diagonal sin difuminar es la doble tinta de los títulos.

## Shapes

Dos formas: la **píldora** (999px) para botones, chuches de jugador, etiquetas y segmentos, y el **envoltorio**, un panel recto cuyo borde de arriba y abajo se recorta en dientes de 2vh (16px en el móvil) con una máscara `conic-gradient`, más dos franjas de rayitas del sellado. Las variantes reutilizan el mismo diente: filas de resultados con los extremos en zigzag, bloques del podio con el borde superior dentado, cabecera del móvil con el borde inferior dentado. Los bloques de configuración son rectángulos suaves (2–2.5vh). En el móvil los botones son más cuadrados (18–24px) para aprovechar el área táctil. Los avatares son círculos.

## Components

### Botones (tele)
Caramelos que se pulsan: píldoras gruesas que suben y rebotan.
- **Principal**: limón con degradado (#ffe063 → limón → #f5b900), Bagel 5vh, canto limón sombra. Uno por pantalla.
- **Secundario**: nata, Baloo 800 2.8vh, canto regaliz suave.
- **Pequeño**: menta, Baloo 800 2.2vh.
- **Estados**: hover sube 0.4vh y escala 1.03 con curva rebote (`cubic-bezier(0.34, 1.56, 0.64, 1)`, 0.18s); active baja 0.4vh; focus con contorno nata de 0.5vh (regaliz en el principal); desactivado = envoltorio sin imprimir (transparente con contorno nata al 55%).

### Envoltorio (tarjeta)
El panel nata con sellado en zigzag; contiene código + QR, jugadores, instrucciones de la intro y equipos. En equipos, el sellado toma el color del equipo (`--sello`).

### Chuche de jugador
Píldora blanca con aro interior de 0.4vh en el color del jugador, bolita brillante y nombre Baloo 800 3.4vh. Entra cayendo y rebotando (0.6s). Desconectado: sin relleno, en gris, contorno a rayas y 💤.

### Etiquetas
Píldoras de nata (HUD, resto del podio) o de regaliz con texto nata (resumen de configuración, detalles de la intro, avisos). La cuenta del HUD urgente pasa a ácido con aro de regaliz.

### Segmentos y casillas (configurar)
Segmentos en píldora con contorno regaliz al 35%; elegido = relleno frambuesa con texto nata. Casillas de 3vh con `accent-color` frambuesa. Minijuego apagado = sin imprimir; activado pero que no encaja = contorno a rayas frambuesa oscura.

### Tabla de resultados y podio
Filas nata con extremos dentados que entran deslizando; la celda de puntos nuevos en ácido. El podio son barritas del color de cada jugador con rayas de azúcar, brillo lateral y número Bagel; alturas 29/22/15vh, entran 3º, 2º, 1º.

### Mando del móvil
- **Cabecera**: color del jugador con rayas de azúcar y borde inferior dentado; nombre en Bagel 1.6rem; botón salir circular de 44px.
- **Botón grande**: 72px mín., radio 18px, `--brillo` sobre `--mi-color`; en la pantalla de entrar es el limón con Bagel. Desactivado = contorno borde regaliz.
- **Botones de opción**: color inyectado por JS con brillo, texto blanco con sombra, grosor interior -8px. Pulsado = contorno nata de 6px por dentro; los demás se atenúan al 25%.
- **Joystick**: galleta de regaliz con anillo de azúcar; palanca = chuche brillante del color del jugador.
- **Formulario de entrar**: envoltorio nata con dientes de 16px; código en Bagel 2.4rem con tracking 0.4em.

## Do's and Don'ts

### Do:
- **Do** usar las variables de `:root` (`--frambuesa`, `--nata`, `--regaliz`, `--limon`, `--menta`, `--acido`) en vez de escribir colores nuevos.
- **Do** envolver los bloques de contenido importantes en el envoltorio nata con dientes de `--diente` (2vh).
- **Do** usar Bagel Fat One solo en títulos y números grandes, y Baloo 2 a 700–800 para todo lo demás.
- **Do** medir la tele en `vh` y mantener el cuerpo en 2.6vh o más; en el móvil, botones de 72px o más y campos de 1.4rem o más.
- **Do** marcar desactivado como envoltorio sin imprimir (solo contorno) y desconectado como gris + contorno a rayas.
- **Do** dejar el fondo en regaliz noche liso durante JUGANDO y respetar `prefers-reduced-motion`.
- **Do** usar emoji en el texto como hace el resto del juego (💤, 🥇, ⚙️).

### Don't:
- **Don't** volver a degradados de cielo nocturno morado, tarjetas de cristal ni brillos neón.
- **Don't** poner más de una cosa limón que se pueda pulsar en la misma pantalla.
- **Don't** usar el ácido para algo que no acabe de cambiar.
- **Don't** usar los colores de jugador como acentos del tema.
- **Don't** usar sombras difuminadas de colores ni desplazamientos diagonales fuera de la doble tinta de los títulos.
- **Don't** pintar texto de Baloo por debajo de 600 de grosor.

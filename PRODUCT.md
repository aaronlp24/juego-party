# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

A group of 2–8 friends playing together in the same room. One device (a TV or a PC/laptop) is the shared screen; everyone else uses their own phone's browser as a controller, with nothing to install. Played about equally on a living-room TV seen from the sofa and on a laptop or monitor seen up close. The project is built by five beginner developers who are friends.

## Product Purpose

Juego Party is a party game made of many small minigames. The TV/PC runs every phase (lobby, team building, intro, play, results, final podium) and all game logic; phones only send what the player presses and show what the TV tells them. Success is a group that gets from "scan the QR" to playing in seconds and keeps playing round after round.

## Positioning

A home-made, offline-capable party game: it runs on the group's own WiFi, phones join by QR or a 4-letter room code, and every minigame is written by one of the friends (credited by author on screen).

## Operating Context

- TV/PC: lobby with room code, QR and URLs; ⚙️ configuration screen; team formation; intro card per minigame with countdown; full-screen minigame canvas with a small HUD on top; results table; podium.
- Phone: join form (code + name), then a controller area whose content is one of these controller types: `espera`, `botones`, `texto`, `joystick`, `dibujo`. Header shows the player's name on their color.
- Sound plays only on the TV.

## Capabilities and Constraints

- No build step: plain HTML, CSS and ES modules. No frameworks. Works without internet (libraries and assets are served locally).
- Shared files (`public/tele/*`, `public/movil/*`, `public/comun/*`, HTML pages) are owned by the group; changes need to be announced.
- Eight fixed player colors in `public/comun/colores.js` (red, blue, green, yellow, purple, orange, pink, cyan); JS injects them as `--color` / `--mi-color` and as inline background colors on phone option buttons.
- Code and comments in Spanish, simple and well commented.
- Minigames draw their own content in a full-screen container; the shell must not fight them.

## Brand Commitments

- Name: "Juego Party". Copy is Spanish, informal and playful, uses emoji throughout (in HTML and JS copy).
- Must not feel serious or corporate.

## Product Principles

- Readable from the sofa first: contrast and size beat style.
- Phones are controllers: instant response, big targets, nothing busy or laggy.
- The TV is the stage; the shell frames minigames and gets out of their way while they play.
- Every player recognizes themselves by their color.

## Accessibility & Inclusion

- Text must stay legible on a TV several metres away and on a laptop up close.
- Phone controls must be usable with thumbs while eyes are on the TV.

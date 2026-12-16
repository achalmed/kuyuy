---
tipo: changelog
estado: activo
---
# CHANGELOG — kuyuy

## [Unreleased]

### Cambiado

- **El banco de Video es la Mediateca** (2026-12-15): sus fotos y sus videos de «Todas», por día y con su búsqueda
  (`estudio-banco.js` de Ruray); un video de la Mediateca muestra el póster que ella ya tiene. Antes no llegaban sus
  videos y de las fotos solo 300.

### Añadido

- **«Recientes» de Prensa** (2026-11-21): `Videos` reenvía `?proyecto=<nombre>` y `video.html` abre ese proyecto
  guardado al arrancar, como su diálogo «Abrir».

### Cambiado

- 2026-11-15 · Diseño medido, segunda pasada (`video.html` y `reels.html`, medidos con el auditor de Qillqa a 1280 y 375 px): los deslizadores suben de 18 a 24 px de alto (el zoom de la línea de tiempo y los del inspector); en los reels, el texto tenue del corte elegido sube al secundario (daba 3,84:1 sobre el velo); los tramos se escriben con «a» y el título de «Borrar» pasa la raya a punto y coma.
- 2026-11-14 · Diseño medido en `video.html`: los rótulos de las miniaturas y del banco dejan los 10 px por 11 (la escala de Qillqa).
- **Con el tema de Qillqa** (2026-10-27, Prensa como una pantalla de Qillqa, editores siempre oscuros): `video.html` cargan
  `estudio-anfitrion.js` de Ruray (y la API lo sirve), así que dentro de un anfitrión toman su paleta oscura, su tinta y
  su letra, sin título propio y con sus avisos. De la cabecera queda solo el nombre del proyecto.

### Añadido

- **Reels de la radio** (2026-11-14, pedido de Edison; `docs/reels-de-la-radio.md`). Página nueva `paginas/reels.html`
  (enlazada desde la cabecera de `video.html`; en Qillqa, `?pagina=reels`) y su API `kuyuy/reels.py` bajo
  `/api/videos/reels/`: desde una emisión del programa (su lote `*cortes*.yml`, carpeta `KUYUY_EMISIONES`) se ven los
  cortes con su texto, se sugieren tramos de la transcripción completa, se ajustan o crean cortes escritos en el lote sin
  perder sus comentarios, se hacen los subtítulos (de la transcripción, al instante, o con Whisper), la muestra de 8 s y
  el reel con el motor de los cortes de Ruray (`shorts.py`, con la cola del estudio), y el reel pasa a la Mediateca con
  la pieza de Prensa de la sesión. Probado con la emisión ep04 (`tests/test_reels.py`, 8 pruebas).
- **Kuyuy nace** (2026-10-21, fase 10.3 de Qillqa): el editor de videos sale de Qillqa (commit `c883356`) con su backend
  (`kuyuy/`, sobre Ruray), sus pruebas, su paquete web `@qillqa/kuyuy` y su página sola, y se lleva de Ruray
  (`f396742`) su página (`paginas/video.html`) y ffmpeg.wasm (`paginas/vendor/ffmpeg/`); la receta de su demo
  (`demo/`, sobre `tiqsi.demo`); su prueba de fronteras exige que no importe nada de Qillqa.

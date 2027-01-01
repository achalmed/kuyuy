---
tipo: changelog
estado: activo
---
# CHANGELOG — kuyuy

## [Unreleased]

### 2026-12-21 · Compartir en una red deja su etiqueta

- «Compartir» el video terminado abre la hoja de redes de Ruray; el video se guarda en la Mediateca con la etiqueta de la
  elegida.

### 2026-12-19 · El editor de video en el celular, a la manera de CapCut

Edison pidió revisar CapCut en su celular, función por función, y traerlo al editor de video: en el celular, con la
forma de CapCut; en la computadora, con la de Kdenlive (la que ya tenía). Se capturó CapCut en un Samsung (editor,
barra principal, barra del clip, velocidad, animaciones, ajustes, filtros, transformación, audio, texto, fondo,
relación de aspecto, transiciones y exportación) y se trajo lo que no depende de la nube ni de la IA de CapCut.

- **Una cara de celular** (`paginas/video-movil.js` y `video-movil.css`, a 760 px o menos): cabecera con Proyectos,
  Ayuda, la resolución y Exportar; visor; fila de reproducción (tiempo, reproducir, cuadro clave ◇, deshacer, rehacer,
  pantalla completa); línea de tiempo con el **cabezal fijo al centro** (se desliza el video), regla «00:00 · 00:02»,
  la pista principal con sus fotogramas, sus uniones de transición y el «+», debajo superposiciones, textos y audio,
  y a la izquierda Silenciar clip y Portada. Se toca un clip para elegirlo, se recorta con sus asas blancas (la pista
  principal es magnética: lo que sigue se corre), se mantiene presionado para moverlo o reordenarlo, se pellizca para
  acercar el tiempo.
- **Barra de herramientas de dos niveles**, como CapCut. Sin nada elegido: Ediciones, Audio (Sonidos, Extraer,
  Grabar), Texto (Agregar texto, Plantillas de texto, Subtítulos automáticos, Stickers), Superposición, Efectos,
  Relación de aspecto, Filtros, Ajustar, Stickers y Fondo. Con un clip: Dividir, Velocidad, Animaciones, Efectos,
  Eliminar, Transformación, Ajustar, Filtros, Volumen, Fundidos, Opacidad, Movimiento, Transición, Revertir, Congelar,
  Duplicar, Sustituir, Extraer audio, Silenciar y Encajar (y las del audio y del texto).
- **Un panel inferior por herramienta**, con su ✓: velocidad en regla logarítmica de 0,1× a 10× con la duración
  «antes → después»; volumen hasta 1000 %; animaciones de entrada, salida y combinadas con su muestra animada;
  filtros de un toque (Vívido, Cálido, Frío, Blanco y negro, Retro, Cine, Suave, Dramático, Noche, Atardecer, Mate)
  con intensidad; Ajustar en círculos (brillo, contraste, saturación, temperatura, viñeta) con «Aplicar a todo»;
  transformación (girar 90°, reflejar, voltear, rotar y **recortar a pantalla completa** con proporciones fijas);
  transición en la unión con «Aplicar a todo»; fondo de color o desenfocado; grabar la voz desde el cabezal; texto
  con plantillas de la marca, fuente, color, trazo, sombra, fondo, espaciado y animación; portada; exportar con
  resolución, cuadros por segundo y tamaño estimado.
- **En el visor**, con dos dedos: pellizcar escala y girar rota (con imán en 0°, ±90° y 180°).
- **Funciones nuevas en las dos caras** (en la computadora, en el panel de propiedades y en Proyecto): girar, reflejar,
  rotar; temperatura y viñeta; desenfoque y grano; revertir y congelar; animaciones de entrada y salida (siete);
  velocidad de 0,1× a 10× y volumen hasta 1000 %; fondo del proyecto negro, de color o desenfocado; color libre,
  cursiva, espaciado, trazo, sombra y fondo del texto; relaciones 4:3 y 3:4. La vista previa hace la misma cuenta que
  montaje.py de ruray (2026-12-19): un video de prueba con todo esto sale igual en la vista y en el MP4.
- `api.py` sirve `video-movil.js` y `video-movil.css` (lista de páginas): entra con el reinicio de la API.

### 2026-12-18 · Mezclador de audio por pista

Lo siguiente de Kdenlive que pidió Edison: su mezclador. El panel derecho del editor de video tiene dos pestañas,
Propiedades y **Mezclador** (recuerda la última). Cada pista con sonido (V1, V2, A1, A2…) tiene su tira:

- **Volumen de la pista** con un fader en dB (de −∞ a +6 dB; doble clic vuelve a 0 dB, la rueda sube o baja 1 dB).
  Se multiplica por el volumen de cada clip.
- **Balance** de izquierda a derecha (doble clic, al centro): baja el canal contrario sin subir el propio.
- **Vúmetro de dos canales** con retención del pico y marca de saturación (clic para borrarla), en verde hasta −12 dB,
  ámbar hasta −3 dB y rojo encima. El maestro mide la salida; al exportar, la mezcla se nivela a −14 LUFS.
- Mute y solo, los mismos de la cabecera de la pista.

La vista previa y la exportación hacen la misma cuenta: en el navegador cada pista es un bus (ganancia y un balance de
dos ganancias, como `pan` en montaje.py de ruray). Cada cambio del mezclador entra al deshacer.

### 2026-12-18 · Lo mejor de Kdenlive en el editor de videos

Edison pidió revisar Kdenlive a detalle y traer sus capacidades. Se abrió Kdenlive 25.12 con un proyecto armado (tres
tomas, música, una composición) y se comparó con el editor. Llega lo que más se usa al editar en Kdenlive:

- **Herramientas** en la barra de la línea de tiempo: Selección (V), Cuchilla (C) y Espaciador (B). La cuchilla corta
  el clip donde se hace clic (con Mayús, todas las pistas), con una línea roja que sigue al puntero y respeta el imán.
  El espaciador arrastra un clip y todo lo que sigue, en todas las pistas sin candado (con Ctrl, solo esa), y hacia
  atrás se detiene al tocar lo que queda quieto.
- **Modos al soltar o pegar**: Normal (el primer hueco libre, como antes), Insertar (entra en el punto y corre lo que
  sigue) y Sobrescribir (tapa lo que haya en ese tramo).
- **Zona de entrada y salida** (I y O): una franja en la regla y sobre las pistas, con Levantar (quita lo de la zona y
  deja el hueco) y Extraer (lo quita y cierra el hueco, con las guías). Al exportar se puede sacar solo la zona.
- **Fundidos desde las esquinas del clip**: un asa arriba a cada lado; el fundido se dibuja como un triángulo.
- **Guías con nombre y tipo** (Guía, Capítulo, Por revisar, Listo), con su color en la regla. Doble clic en la regla
  para nombrarlas y una lista en el panel Proyecto para saltar a cada una.
- **Tiempo escrito**: un clic en el contador deja escribir 83, 1:23, 1:23,5, 0:00:01:15 (con cuadros), +2 o -1,5.
- **Vista**: insignias V1, V2, A1, T1 en las cabeceras de pista; fotogramas de los clips a pleno color con el nombre
  en una pastilla legible; el clip elegido con borde; botones para mostrar u ocultar fotogramas y ondas.
- La barra de estado dice la herramienta y el modo.

### Cambiado

- **Las favoritas del celular, con corazón y al día** (2026-12-16, Edison). En el banco del editor de video, las fotos
  y videos favoritos de la Mediateca llevan un corazón, hay un filtro «Favoritas» y el banco se actualiza solo cuando
  la Mediateca cambia (ruray `estudio-banco.js`).

- **La marca a un toque y lo arrastrado de la Mediateca** (2026-12-16, Edison). El banco tiene accesos por carpeta
  (Mediateca y las de la marca), y una foto o un video arrastrado desde la Mediateca (vista dividida) entra a la línea
  de tiempo, en la pista donde se suelta.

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

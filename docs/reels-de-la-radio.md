---
tipo: propuesta
estado: activo
fecha: 2026-11-14
---
# Reels de la radio en Kuyuy

Pedido de Edison (2026-11-14): los reels o cortes del programa de radio se producen desde Qillqa, en el editor de
videos (Kuyuy), y no en la terminal.

## 1. Lo que había

| pieza | dónde | qué hace |
|---|---|---|
| el lote de cortes | `radio/emisiones/<emisión>/08-cortes.yml` (git del programa) | episodio, fuente (audio o video), retrato, marca (programa, emisora, quién habla), `correcciones` de Whisper y la lista de `cortes` (`entra`, `sale`, `formato`, `estado`, `titulo`, `rotulo`, `frases`) |
| la grabación y su transcripción | `$VIDEOS_DIR/radio/emisiones/<emisión>/audio/` (fuera de git) | el directo completo y su transcripción con tiempos por palabra (paso 08 del programa, `raphi transcribir`) |
| el motor | `ruray/estudio/video/shorts/shorts.py` (Ruray) | `subtitular` (Whisper por corte → `<base>.palabras.json`), `render` (audiograma o reencuadre 1080×1920, marca de Unancha, subtítulos palabra a palabra, −14 LUFS), portadas y proyecto de Kdenlive |
| el editor | `kuyuy/paginas/video.html` | línea de tiempo libre; ya usa del mismo motor los subtítulos automáticos (`api/subtitular-video`) y la marca de los títulos |

El flujo era: elegir los tramos leyendo la transcripción, escribirlos a mano en el lote, `shorts.py subtitular`,
`shorts.py render --muestra 8`, revisar en grupo, `render` y subir a mano a las redes.

## 2. Cómo queda dentro de Kuyuy

Una página nueva del editor, **Reels** (`paginas/reels.html`, junto a `video.html`), con tres pasos sobre una emisión:

1. **Emisión**: la lista de emisiones con lote (las carpetas de `KUYUY_EMISIONES`), con cuántos cortes tienen, cuántos
   están publicables y cuántos ya salieron.
2. **Cortes**: los del lote, con su tramo, su estado y su texto (sacado de la transcripción). Cada corte se ajusta
   (entrada, salida, titular, rótulo, formato, estado) o se crea uno nuevo desde una **sugerencia**.
3. **Reel**: subtítulos automáticos, muestra de 8 s, render completo y, con la Mediateca, **Guardar en la Mediateca**
   (vinculado a la pieza de Prensa con que se abrió el editor).

### Sin duplicar motores

- **El motor es `shorts.py`**, el mismo que la terminal: Kuyuy lo toma del servidor del estudio
  (`ruray.comun.servidor().montaje.shorts()`) y llama a `leer_lote`, `cargar_palabras`, `transcribir`,
  `escribir_ass` y `comando_render`. Los archivos salen con los mismos nombres y en la misma carpeta (`salida` del lote):
  un corte hecho en Kuyuy se puede rehacer en la terminal y al revés.
- **La cola de video es la de Ruray** (`SEMAFORO_VIDEO`: un ffmpeg o un Whisper a la vez, con el editor).
- **La Mediateca y la pieza de Prensa**, por el puente de Ruray (`ruray.mediateca.ingresar_ruta`), como «Guardar en la
  Fototeca» del editor.
- **La transcripción completa** la sigue haciendo Raphi (`raphi transcribir`, paso 08); Kuyuy la lee, en los dos
  formatos que hay (el JSON de Whisper con `segments[].words[]` y la lista `[{start, end, text, words: [{w, s, e}]}]`).

### El lote sigue siendo la fuente

El lote es el contrato del programa (`ruray/estudio/video/shorts/README.md` §El lote) y vive en el git de `radio`.
Kuyuy no guarda cortes en otra parte: los **escribe en el lote** con una edición quirúrgica que conserva los comentarios
(cambia solo la línea de la clave, o añade el corte al final de `cortes:`), vuelve a leer el archivo y, si no quedó
exactamente lo pedido, lo deja como estaba. El cambio se ve con `git diff` en `radio` y se confirma allí.

### Sugerir fragmentos

Con la transcripción completa, Kuyuy propone tramos de 30 a 75 s que empiezan y terminan en frase (corte en un punto
y en una pausa), con habla continua (sin silencios largos) y con cifras, nombres o palabras fuertes (`ley`,
`presupuesto`, `Ayacucho`…), sin pisar los cortes que ya están. Es una ayuda para leer menos, no un juicio: el titular
y el estado los pone quien edita, y lo sugerido entra como `estado: verificar`.

### Subtítulos automáticos

Si la transcripción completa cubre el tramo, las palabras salen de ella al instante (sin Whisper) con las `frases` del
corte aplicadas; si no, se transcribe el tramo con Whisper (`shorts.transcribir`, lento en CPU). En los dos casos se
escribe `<base>.palabras.json` con el formato de `shorts.py subtitular`, y `cargar_palabras` aplica las `correcciones`
del lote al componer.

### Plantilla de la marca

La del motor: cabecera del programa, titular, rótulo de fuente, retrato con onda (audiograma) o video recortado
(reencuadre), nombre de quien habla, subtítulos palabra a palabra y barra de progreso, con los colores, la letra y las
zonas seguras de Unancha. Para lo que el motor no hace (música, transiciones), el editor de video de siempre.

## 3. Configuración

| variable | qué es | en Qillqa |
|---|---|---|
| `KUYUY_EMISIONES` | carpeta con una subcarpeta por emisión, cada una con su lote (`*cortes*.yml`, `tipo: lote_cortes`) | la carpeta `emisiones` del programa de radio, por el `.env` de operaciones |
| `VIDEOS_DIR`, `IDENTIDAD_PERFIL`, `UNANCHA_DIR` | las que ya resuelve el lote y el motor | ya están |

Sin `KUYUY_EMISIONES`, la página lo dice y no muestra nada. Nada del programa ni del despacho está en el código.

## 4. Límite honesto

- No sube a las redes: el reel queda en la salida del lote y en la Mediateca; publicar sigue siendo de una persona.
- No transcribe la emisión completa (Raphi, paso 08): sin esa transcripción no hay sugerencias ni texto del corte, y
  los subtítulos se hacen con Whisper por corte.
- No hace portadas ni el proyecto de Kdenlive (siguen en `shorts.py portadas` y `kdenlive`).
- Las sugerencias son heurísticas de texto: no oyen el tono ni saben si el dato está verificado.
- Escribe en el git de `radio` sin confirmar: el commit lo hace quien edita.
- Probado el 2026-11-14 con la emisión ep04 (copia del lote con la salida en una carpeta temporal): su lote cita a mano
  un retrato que ya no existe en el perfil de marca (`imagen: "~/Documents/09 trabajo/…/alejandro-manay-busto.png"`), y
  el perfil tampoco tiene `retratos/recorte-titular.png`. Hasta que el programa pase sus lotes a `imagen: perfil` y el
  perfil tenga ese retrato, el audiograma se detiene con ese aviso (el reencuadre no lo necesita).

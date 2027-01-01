---
tipo: readme
estado: activo
---
# paginas/ — la página del editor de videos

La sirve la base común de los editores (Ruray) bajo `/api/videos/` (`Editor.carpeta` de `kuyuy/api.py`): primero de
aquí y, lo común del estudio (`estudio-tema.css`, `estudio-iconos.js`, `estudio-movil.js`, `estudio-banco.js`), desde Ruray. Pide todo
relativo a su carpeta (`api("api/x")` → `/api/videos/api/x`); no se reescribe para el servidor.

| archivo | qué es |
|---|---|
| `video.html` | edición de video con línea de tiempo (en la computadora, al estilo de Kdenlive; en el celular, de CapCut): pistas de video, superposición, texto y audio; herramientas Selección, Cuchilla y Espaciador y modos Normal, Insertar y Sobrescribir (como Kdenlive); recortar normal u ondulado, imán, guías con nombre y tipo, zona de entrada y salida (Levantar, Extraer, exportar solo la zona), deshacer; velocidad, volumen, fundidos (también arrastrando las esquinas del clip), mezclador por pista (volumen en dB, balance, vúmetros, mute y solo), transiciones, Ken Burns, color; títulos y rótulos de la marca, marcos y logos, zonas seguras; música con ducking; subtítulos automáticos palabra a palabra (Whisper); exporta con ffmpeg en la computadora (−14 LUFS) o con ffmpeg.wasm en el navegador. Rutas del servidor: `../../ruray/estudio/editor/servidor/README.md` |
| `video-movil.js`, `video-movil.css` | la cara de celular de `video.html` (a 760 px o menos), a la manera de CapCut: cabezal fijo al centro, barra de herramientas de dos niveles y un panel inferior por herramienta; usa el modelo, el historial y el compositor de `video.html` |
| `vendor/ffmpeg/` | ffmpeg.wasm 0.12 (núcleo de un hilo, GPL-2.0-or-later; clase y utilidades MIT) que `video.html` carga solo al exportar en el navegador; origen, sha256, licencias y actualización en su README |

/* ====================================================================================================
   video-movil.js — el editor de video en el celular, con la forma de CapCut (2026-12-19)
   ----------------------------------------------------------------------------------------------------
   A 760 px o menos, la página (video.html, que en la computadora tiene la forma de Kdenlive) cambia de cara:
   cabecera con Proyectos, Ayuda, la resolución y Exportar; el visor; la fila de reproducción (tiempo, reproducir,
   cuadro clave, deshacer, rehacer, pantalla completa); la línea de tiempo con el cabezal FIJO al centro (se
   desliza el video, no el cabezal), la pista principal con sus fotogramas, sus uniones de transición y el «+», y
   debajo superposiciones, textos y audio; abajo, la barra de herramientas de dos niveles (sin nada elegido: la
   del proyecto; con un clip elegido: la del clip) y, para cada herramienta, un panel inferior con su ✓.

   No duplica el editor: el modelo (P), la selección (U.sel), el historial, el compositor, dividir, borrar,
   agregarMedio, aplicarPropiedad, la subida y la exportación son los de video.html. Las propiedades nuevas
   (giro, espejo, rotación, temperatura, viñeta, efectos, revertir, congelar, animaciones, fondo, estilo del
   texto) son las del contrato de montaje.py, así que lo que se ve aquí es lo que sale al exportar.
   ==================================================================================================== */
(function(){
"use strict";

const MQ = matchMedia("(max-width: 760px)");
const M = {on:false, pps:56, grupo:null, prog:0, gesto:null, pinza:null, hoja:null, pestana:{}, ultimoClip:null};
const PPS_M = [8, 400];

/* ---------- íconos que faltan en el juego común (trazos de Lucide, ISC, misma geometría 24/2) ---------- */
const ICO = {
  "m-velocidad":'<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>',
  "m-animacion":'<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/>',
  "m-girar":'<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>',
  "m-reflejar":'<path d="m3 7 5 5-5 5V7"/><path d="m21 7-5 5 5 5V7"/><path d="M12 20v2"/><path d="M12 14v2"/><path d="M12 8v2"/><path d="M12 2v2"/>',
  "m-voltear":'<path d="m17 3-5 5-5-5h10"/><path d="m17 21-5-5-5 5h10"/><path d="M4 12H2"/><path d="M10 12H8"/><path d="M16 12h-2"/><path d="M22 12h-2"/>',
  "m-opacidad":'<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>',
  "m-revertir":'<polygon points="11 19 2 12 11 5 11 19"/><polygon points="22 19 13 12 22 5 22 19"/>',
  "m-congelar":'<line x1="2" x2="22" y1="12" y2="12"/><line x1="12" x2="12" y1="2" y2="22"/><path d="m20 16-4-4 4-4"/><path d="m4 8 4 4-4 4"/><path d="m16 4-4 4-4-4"/><path d="m8 20 4-4 4 4"/>',
  "m-sustituir":'<path d="M14 4a2 2 0 0 1 2-2"/><path d="M16 10a2 2 0 0 1-2-2"/><path d="M20 2a2 2 0 0 1 2 2"/><path d="M22 8a2 2 0 0 1-2 2"/><path d="m3 7 3 3 3-3"/><path d="M6 10V5a3 3 0 0 1 3-3h1"/><rect x="2" y="14" width="8" height="8" rx="2"/>',
  "m-extraer":'<path d="M2 10v3"/><path d="M6 6v11"/><path d="M10 3v18"/><path d="M14 8v7"/><path d="M18 5v13"/><path d="M22 10v3"/>',
  "m-mic":'<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/>',
  "m-relacion":'<rect width="12" height="20" x="6" y="2" rx="2"/><rect width="20" height="12" x="2" y="6" rx="2"/>',
  "m-sticker":'<path d="M15.5 3H5a2 2 0 0 0-2 2v14c0 1.1.9 2 2 2h14a2 2 0 0 0 2-2V8.5L15.5 3Z"/><path d="M14 3v4a2 2 0 0 0 2 2h4"/><path d="M8 13h.01"/><path d="M16 13h.01"/><path d="M10 16s.8 1 2 1c1.3 0 2-1 2-1"/>',
  "m-filtros":'<circle cx="9" cy="9" r="7"/><circle cx="15" cy="15" r="7"/>',
  "m-transicion":'<path d="M4 6l8 6-8 6z"/><path d="M20 6l-8 6 8 6z"/>',
  "m-clave":'<path d="M12 3 21 12 12 21 3 12z"/><path d="M12 9v6"/><path d="M9 12h6"/>',
  "m-ayuda":'<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
  "m-dividir":'<path d="M5 4h4v16H5"/><path d="M19 4h-4v16h4"/>',
  "m-volver":'<path d="m15 18-6-6 6-6"/>',
  "m-abajo":'<path d="m6 9 6 6 6-6"/>',
  "m-fundidos":'<path d="M2 20 10 6"/><path d="M22 20 14 6"/><path d="M10 6h4"/>',
  "m-movimiento":'<path d="M5 9 2 12l3 3"/><path d="m9 5 3-3 3 3"/><path d="m15 19-3 3-3-3"/><path d="m19 9 3 3-3 3"/><path d="M2 12h20"/><path d="M12 2v20"/>',
  "m-efectos":'<path d="M15 4V2"/><path d="M15 16v-2"/><path d="M8 9h2"/><path d="M20 9h2"/><path d="M17.8 11.8 19 13"/><path d="M15 9h.01"/><path d="M17.8 6.2 19 5"/><path d="m3 21 9-9"/><path d="M12.2 6.2 11 5"/>',
  "m-encaje":'<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M8 12h8"/><path d="M12 8v8"/>',
  "m-portada":'<path d="M12 20h9"/><path d="M16.376 3.622a1 1 0 0 1 3.002 3.002L7.368 18.635a2 2 0 0 1-.855.506l-2.872.838a.5.5 0 0 1-.62-.62l.838-2.872a2 2 0 0 1 .506-.854z"/>',
};
const svgDe = cuerpo => '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + cuerpo + "</svg>";
const ic = n => ICO[n] ? svgDe(ICO[n]) : (icono(n) || "");

/* ---------- utilidades ---------- */
const mmss = s => { s = Math.max(0, s || 0); const m = Math.floor(s / 60), r = Math.floor(s % 60); return String(m).padStart(2, "0") + ":" + String(r).padStart(2, "0"); };
const seg1 = s => (Math.round(s * 10) / 10).toFixed(1).replace(".", ",") + " s";
const elegido = () => U.sel.size === 1 ? clip([...U.sel][0]) : null;
const base = () => pistaBase();
const esBase = c => c && c.pista === base();
const pad = () => Math.round(($("#m-scroll").clientWidth || 360) / 2);
const enCabezal = pid => P.clips.filter(c => c.pista === pid && U.t >= c.inicio - EPS && U.t < finClip(c) - EPS)[0] || null;
const minDur = () => Math.max(1 / P.fps, 0.1);
function vibrar(){ try{ navigator.vibrate && navigator.vibrate(12); }catch(_){ } }
/* Corre en `delta` todo lo que empieza en `desde` o después en la pista (la pista principal es magnética, como
   en CapCut: lo que cambia de largo empuja o jala lo que sigue). */
function correr(pid, desde, delta, excepto){
  if(Math.abs(delta) < EPS) return;
  for(const c of P.clips) if(c.pista === pid && c.id !== excepto && c.inicio >= desde - CONTIGUO_M) c.inicio = Math.max(0, c.inicio + delta);
}
const CONTIGUO_M = 0.05;
/* El clip con el que trabaja una herramienta del proyecto: el elegido, o el de la pista principal bajo el cabezal. */
function clipParaHerramienta(tipos){
  let c = elegido();
  if(!c || (tipos && !tipos.includes(c.tipo))) c = enCabezal(base());
  if(!c || (tipos && !tipos.includes(c.tipo))) c = P.clips.filter(x => !tipos || tipos.includes(x.tipo)).sort((a, b) => a.inicio - b.inicio)[0];
  if(!c){ toast("Primero agrega un video o una foto con «+»"); return null; }
  U.sel = new Set([c.id]); return c;
}

/* ====================================================================================================
   Construcción (una vez) y activación
   ==================================================================================================== */
function construir(){
  document.body.insertAdjacentHTML("afterbegin", `
  <div id="m-cab">
    <button class="m-icono" id="m-proyectos" title="Proyectos">${ic("carpeta")}</button>
    <button class="m-icono" id="m-ayuda" title="Ayuda">${ic("m-ayuda")}</button>
    <span class="m-empuje"></span>
    <button class="m-pildora" id="m-res" title="Resolución y cuadros por segundo"><span></span>${ic("m-abajo")}</button>
    <button class="m-primario" id="m-exportar">Exportar</button>
  </div>`);
  $("#app").insertAdjacentHTML("beforeend", `
  <div id="m-trans">
    <span id="m-tiempo"></span>
    <button class="m-icono" id="m-play" title="Reproducir">${ic("reproducir")}</button>
    <span class="derecha">
      <button class="m-icono" id="m-clave" title="Cuadro clave: fija el encuadre en este punto del clip">${ic("m-clave")}</button>
      <button class="m-icono" id="m-deshacer" title="Deshacer">${ic("deshacer")}</button>
      <button class="m-icono" id="m-rehacer" title="Rehacer">${ic("rehacer")}</button>
      <button class="m-icono" id="m-pantalla" title="Pantalla completa">${ic("ajustar")}</button>
    </span>
  </div>
  <section id="m-linea" aria-label="Línea de tiempo">
    <div id="m-scroll"><div id="m-cont"></div></div>
    <div class="m-cabezal"></div>
    <button id="m-mas" title="Agregar video o foto">${ic("mas")}</button>
  </section>
  <nav id="m-barra" aria-label="Herramientas"><button id="m-volver" title="Volver">${ic("m-volver")}</button><div id="m-herr"></div></nav>`);
  document.body.insertAdjacentHTML("beforeend", `<div id="m-hoja-fondo"></div><section id="m-hoja" role="dialog" aria-modal="true"></section>`);

  $("#m-proyectos").onclick = () => $("#b-abrir").click();
  $("#m-ayuda").onclick = hojaAyuda;
  $("#m-res").onclick = hojaExportar;
  $("#m-exportar").onclick = hojaExportar;
  $("#m-play").onclick = () => U.reproduciendo ? pausar() : reproducir(1);
  $("#m-deshacer").onclick = () => Hist.atras();
  $("#m-rehacer").onclick = () => Hist.adelante();
  $("#m-pantalla").onclick = () => { document.body.classList.toggle("m-pantalla"); requestAnimationFrame(ajustarVisor); };
  $("#m-clave").onclick = cuadroClave;
  $("#m-mas").onclick = () => hojaBanco("principal");
  $("#m-volver").onclick = () => { if(U.sel.size){ U.sel = new Set(); } else M.grupo = null; pintarLinea(); pintarPropiedades(); pedirCuadro(); };
  $("#m-hoja-fondo").onclick = () => cerrarHoja(true);
  const sc = $("#m-scroll");
  sc.addEventListener("scroll", alDeslizar, {passive:true});
  sc.addEventListener("pointerdown", alTocar);
  sc.addEventListener("pointermove", alMover);
  sc.addEventListener("pointerup", alSoltar);
  sc.addEventListener("pointercancel", alCancelar);
  sc.addEventListener("wheel", ev => { if(!(ev.ctrlKey || ev.metaKey)) return; ev.preventDefault();
    zoomM(M.pps * (ev.deltaY < 0 ? 1.15 : 1 / 1.15)); }, {passive:false});
  // Pellizco en la línea (dos dedos): acerca o aleja el tiempo, con el cabezal quieto. Un gesto en curso
  // (recortar, mover) bloquea el desplazamiento del navegador.
  sc.addEventListener("touchstart", ev => { if(ev.touches.length === 2){ M.pinza = {d0:distToques(ev), pps0:M.pps}; cancelarPulsacion(); } }, {passive:true});
  sc.addEventListener("touchmove", ev => {
    if(M.pinza && ev.touches.length === 2){ ev.preventDefault(); zoomM(M.pinza.pps0 * distToques(ev) / M.pinza.d0); return; }
    if(M.gesto && (M.gesto.tipo === "asa" || M.gesto.tipo === "mover")) ev.preventDefault();
  }, {passive:false});
  sc.addEventListener("touchend", ev => { if(ev.touches.length < 2) M.pinza = null; }, {passive:true});
  addEventListener("resize", () => { if(M.on){ pintarLineaM(); posMas(); } });
}
const distToques = ev => Math.hypot(ev.touches[0].clientX - ev.touches[1].clientX, ev.touches[0].clientY - ev.touches[1].clientY) || 1;

function activar(on){
  M.on = on; document.body.classList.toggle("m-on", on);
  if(!on){ cerrarHoja(false); document.body.classList.remove("m-pantalla"); }
  requestAnimationFrame(() => { ajustarVisor(); if(on){ pintarTodoM(); } });
}
function pintarTodoM(){ pintarLineaM(); pintarBarra(); pintarTiempo(); pintarCab(); }

/* ---------- ganchos: lo que repinta la página repinta también la cara del celular ---------- */
function enganchar(){
  const tras = (nombre, fn) => { const orig = window[nombre]; if(typeof orig !== "function") return;
    window[nombre] = function(){ const r = orig.apply(this, arguments); if(M.on) try{ fn.apply(this, arguments); }catch(e){ console.error(e); } return r; }; };
  // Las declaraciones de función globales se pueden reasignar: las llamadas internas de video.html pasan por aquí.
  tras("pintarLinea", () => { pintarLineaM(); pintarBarra(); pintarCab(); if(M.hoja && M.hoja.repintar) M.hoja.repintar(); });
  tras("moverCabezal", () => { seguirCabezal(); });
  tras("pintarTc", pintarTiempo);
  tras("reproducir", () => { $("#m-play").innerHTML = ic("pausa"); });
  tras("pausar", () => { $("#m-play").innerHTML = ic("reproducir"); });
  tras("pintarBanco", () => { if(M.hoja && M.hoja.banco) M.hoja.repintar(); });
  tras("pintarEstado", pintarCab);
}

/* ====================================================================================================
   Cabecera y reproducción
   ==================================================================================================== */
function pintarCab(){
  const b = $("#m-res span"); if(b) b.textContent = (P.res || 1080) + "P";
  $("#m-deshacer").disabled = !(Hist.pos > 0); $("#m-rehacer").disabled = !(Hist.pos < Hist.pila.length - 1);
}
function pintarTiempo(){ const e = $("#m-tiempo"); if(e) e.innerHTML = mmss(U.t) + " <small>/ " + mmss(duracionTotal()) + "</small>"; }
/* Cuadro clave (◇): fija en el inicio o en el final del clip (el más cercano al cabezal) el encuadre que se ve
   ahora; luego se mueve o se pellizca en el visor y el Ken Burns va de uno al otro. */
function cuadroClave(){
  const c = clipParaHerramienta(["video", "imagen"]); if(!c) return;
  const k = clamp((U.t - c.inicio) / Math.max(c.duracion, EPS), 0, 1), ahora = interpolarKb(c, k);
  if(k < 0.5){ c.kb.ini = {...ahora}; toast("Cuadro clave al inicio del clip: mueve o pellizca el video en el visor"); }
  else{ c.kb.fin = {...ahora}; toast("Cuadro clave al final del clip: mueve o pellizca el video en el visor"); }
  if(JSON.stringify(c.kb.ini) === JSON.stringify(c.kb.fin)){ c.kb.fin = {...c.kb.fin}; }
  irA(k < 0.5 ? c.inicio : finClip(c) - 1 / P.fps); vibrar(); cambio();
}

/* ====================================================================================================
   Línea de tiempo (cabezal fijo al centro)
   ==================================================================================================== */
function anchoTotal(){ return pad() * 2 + Math.max(duracionTotal(), 1) * M.pps; }
function seguirCabezal(){
  const sc = $("#m-scroll"); if(!sc || M.gesto) return;
  const x = Math.round(U.t * M.pps);
  if(Math.abs(sc.scrollLeft - x) >= 1){ M.prog++; sc.scrollLeft = x; }
}
function alDeslizar(){
  if(M.prog > 0){ M.prog--; return; }
  if(M.gesto && M.gesto.tipo !== "pulsar") return;
  if(U.reproduciendo) pausar();
  const t = clamp($("#m-scroll").scrollLeft / M.pps, 0, duracionTotal());
  U.t = t; sincronizar(t, false); pedirCuadro(); pintarTiempo();
  posMas();
}
function zoomM(pps){
  M.pps = clamp(pps, PPS_M[0], PPS_M[1]); pintarLineaM(); M.prog++; $("#m-scroll").scrollLeft = U.t * M.pps;
}
function pasoReglaM(){ const ps = [0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300]; return ps.find(p => p * M.pps >= 70) || 600; }
function miniaturasM(c, w, alto){
  if(!visual(c)) return "";
  if(c.tipo === "imagen") return `<div class="m-tira"><img alt="" src="${esc(miniatura(c.origen))}" style="width:100%"></div>`;
  const m = MED[c.origen] || {}, paso = alto, n = Math.min(60, Math.max(1, Math.ceil(w / paso)));
  const grano = M.pps >= 40 ? 0.5 : M.pps >= 12 ? 2 : 5;
  const src = i => { const s = c.congelar ? c.entrada : c.entrada + (i * paso / M.pps) * c.velocidad;
    const t = Math.min(m.dur ? Math.max(0, m.dur - 0.1) : s, Math.round(s / grano) * grano);
    return api("/api/fotograma?origen=" + encodeURIComponent(c.origen) + "&t=" + t.toFixed(1) + "&alto=64"); };
  return `<div class="m-tira">${Array.from({length:n}, (_, i) => `<img loading="lazy" decoding="async" alt="" style="width:${paso}px" src="${esc(src(i))}" onerror="this.remove()">`).join("")}</div>`;
}
function ondaM(cv, c){
  const o = onda(c.origen); if(!o){ setTimeout(() => { if(cv.isConnected) ondaM(cv, c); }, 600); return; }
  const w = Math.min(4000, Math.max(2, Math.round(c.duracion * M.pps))), h = 22; cv.width = w; cv.height = h; cv.style.width = w + "px";
  const g = cv.getContext("2d"); g.fillStyle = css("--est-exito"); const vol = c.silencio ? 0 : Math.min(2, c.volumen);
  for(let x = 0; x < w; x += 2){
    const i = Math.floor((c.entrada + (x / M.pps) * c.velocidad) * o.porSeg), j = Math.floor((c.entrada + ((x + 2) / M.pps) * c.velocidad) * o.porSeg);
    let mx = 0; for(let k = i; k <= Math.max(i, j - 1) && k < o.picos.length; k++) if(o.picos[k] > mx) mx = o.picos[k];
    const a = Math.max(1, Math.min(h, mx * vol * h)); g.fillRect(x, (h - a) / 2, 1.5, a);
  }
}
function htmlClipM(c, fila, X){
  const x = X + c.inicio * M.pps, w = Math.max(6, c.duracion * M.pps), sel = U.sel.has(c.id);
  const alto = fila === "principal" ? 56 : 34;
  let dentro = "";
  if(visual(c)) dentro = miniaturasM(c, w, alto);
  else if(c.tipo === "audio") dentro = `<canvas data-onda="${c.id}"></canvas><span class="rot">${esc(c.nombre || (MED[c.origen] || {}).nombre || "Audio")}</span>`;
  else if(c.tipo === "texto"){ const t = c.texto || {}; dentro = `<span class="rot">${esc(t.contenido || (t.palabras || []).map(p => p.p).join(" ") || "Texto")}</span>`; }
  const marcas = [];
  if(c.silencio && c.tipo !== "texto") marcas.push(ic("silencio"));
  if(c.invertir) marcas.push(ic("m-revertir"));
  if(c.congelar) marcas.push(ic("m-congelar"));
  if(c.anim) marcas.push(ic("m-animacion"));
  let claves = "";
  if(visual(c) && JSON.stringify(c.kb.ini) !== JSON.stringify(c.kb.fin)) claves = `<i class="clave" style="left:3px"></i><i class="clave" style="left:${w - 3}px"></i>`;
  return `<div class="m-clip ${c.tipo}${fila === "sup" ? " superpuesto" : ""}${sel ? " sel" : ""}" data-id="${c.id}" style="left:${x}px;width:${w}px">
    ${dentro}${claves}${marcas.length ? `<span class="ico-esq">${marcas.join("")}</span>` : ""}
    ${sel ? `<span class="m-dura">${seg1(c.duracion)}</span><span class="m-asa izq" data-asa="izq"></span><span class="m-asa der" data-asa="der"></span>` : ""}</div>`;
}
function pintarLineaM(){
  if(!M.on) return;
  const cont = $("#m-cont"), sc = $("#m-scroll"); if(!cont) return;
  const X = pad(), W = anchoTotal(), fin = Math.max(duracionTotal(), 1);
  const partes = [];
  // Regla: «00:00 · 00:02 · …» (como CapCut)
  const p = pasoReglaM(); let regla = "";
  for(let t = 0; t <= fin + p; t += p){ regla += `<span style="left:${X + t * M.pps}px">${mmss(t)}</span>`;
    if(t + p / 2 <= fin + p) regla += `<i style="left:${X + (t + p / 2) * M.pps}px"></i>`; }
  partes.push(`<div id="m-regla" style="width:${W}px">${regla}</div>`);
  // Pista principal, con sus uniones (transiciones) y, a su izquierda, Silenciar y Portada
  const pb = pista(base()) || {};
  const principales = P.clips.filter(c => c.pista === base()).sort((a, b) => a.inicio - b.inicio);
  let uniones = "";
  for(let i = 1; i < principales.length; i++){
    const a = principales[i - 1], b = principales[i];
    if(Math.abs(finClip(a) - b.inicio) < CONTIGUO_M)
      uniones += `<button class="m-union${b.transicion ? " con" : ""}" data-union="${b.id}" style="left:${X + b.inicio * M.pps}px" title="Transición">${ic(b.transicion ? "m-transicion" : "m-dividir")}</button>`;
  }
  partes.push(`<div class="m-fila principal" data-pista="${base()}" style="width:${W}px">
    <div id="m-lado" style="left:${X - 136}px;top:6px">
      <button class="m-lado-b${pb.silencio ? " on" : ""}" id="m-silenciar">${ic(pb.silencio ? "silencio" : "volumen")}Silenciar clip</button>
      <button class="m-lado-b" id="m-portada">${ic("m-portada")}Portada</button></div>
    ${principales.map(c => htmlClipM(c, "principal", X)).join("")}${uniones}</div>`);
  // Superposiciones, textos y audio: una fila por pista con algo
  const filas = [
    ...P.pistas.filter(q => q.tipo === "video" && q.id !== base()).map(q => [q, "sup"]),
    ...P.pistas.filter(q => q.tipo === "texto").map(q => [q, "texto"]),
    ...P.pistas.filter(q => q.tipo === "audio").map(q => [q, "audio"]),
  ];
  let hayAudio = false;
  for(const [q, tipo] of filas){
    const cs = P.clips.filter(c => c.pista === q.id); if(!cs.length) continue;
    if(tipo === "audio") hayAudio = true;
    partes.push(`<div class="m-fila" data-pista="${q.id}" style="width:${W}px">${cs.map(c => htmlClipM(c, tipo, X)).join("")}</div>`);
  }
  if(!hayAudio) partes.push(`<div class="m-fila" style="width:${W}px"><button class="m-agregar" data-agregar="audio" style="left:${X}px">${ic("mas")}Agregar audio</button></div>`);
  partes.push(`<div style="height:60px;width:${W}px"></div>`);
  cont.style.width = W + "px"; cont.innerHTML = partes.join("");
  cont.querySelectorAll("canvas[data-onda]").forEach(cv => ondaM(cv, clip(cv.dataset.onda)));
  $("#m-silenciar").onclick = ev => { ev.stopPropagation(); const q = pista(base()); if(!q) return;
    q.silencio = !q.silencio; Mezcla.aplicarTodo(); toast(q.silencio ? "Audio de la pista principal silenciado" : "Audio de la pista principal activo"); cambio(); };
  $("#m-portada").onclick = ev => { ev.stopPropagation(); hojaPortada(); };
  M.prog++; sc.scrollLeft = Math.round(U.t * M.pps);
  posMas();
}
function posMas(){
  const f = document.querySelector("#m-cont .m-fila.principal"), b = $("#m-mas"); if(!f || !b) return;
  b.style.top = (f.offsetTop - $("#m-scroll").scrollTop + (56 - 40) / 2) + "px";
}

/* ---------- gestos en la línea: tocar elige; mantener y arrastrar mueve; las asas recortan ---------- */
let temporizador = 0;
function cancelarPulsacion(){ clearTimeout(temporizador); if(M.gesto && M.gesto.tipo === "pulsar") M.gesto = null; }
function alTocar(ev){
  if(ev.pointerType === "mouse" && ev.button !== 0) return;
  if(M.pinza) return;
  const asa = ev.target.closest(".m-asa"), cl = ev.target.closest(".m-clip");
  const g = {x0:ev.clientX, y0:ev.clientY, t0:performance.now(), id:ev.pointerId, objetivo:ev.target};
  if(asa && cl){
    const c = clip(cl.dataset.id); if(!c) return;
    if(bloqueado(c)){ avisarBloqueo(); return; }
    Object.assign(g, {tipo:"asa", lado:asa.dataset.asa, c, foto:JSON.stringify(P.clips), orig:JSON.parse(JSON.stringify(c))});
    M.gesto = g; $("#m-scroll").setPointerCapture(ev.pointerId); ev.preventDefault(); return;
  }
  M.gesto = Object.assign(g, {tipo:"pulsar", c:cl ? clip(cl.dataset.id) : null});
  if(cl){
    clearTimeout(temporizador);
    temporizador = setTimeout(() => {   // mantener presionado: levantar el clip para moverlo
      if(!M.gesto || M.gesto.tipo !== "pulsar" || !M.gesto.c || bloqueado(M.gesto.c)) return;
      const c = M.gesto.c;
      Object.assign(M.gesto, {tipo:"mover", foto:JSON.stringify(P.clips), orig:JSON.parse(JSON.stringify(c))});
      try{ $("#m-scroll").setPointerCapture(M.gesto.id); }catch(_){ }
      U.sel = new Set([c.id]); pintarLineaM(); pintarBarra();
      const e = document.querySelector(`.m-clip[data-id="${c.id}"]`); if(e) e.classList.add("levantado");
      vibrar();
    }, 380);
  }
}
function imanM(t, excepto){
  const umbral = 10 / M.pps, pts = [0, U.t];
  for(const c of P.clips) if(c.id !== excepto){ pts.push(c.inicio, finClip(c)); }
  let mejor = t, d = umbral;
  for(const p of pts) if(Math.abs(p - t) < d){ d = Math.abs(p - t); mejor = p; }
  return mejor;
}
function alMover(ev){
  const g = M.gesto; if(!g || ev.pointerId !== g.id) return;
  const dx = ev.clientX - g.x0, dy = ev.clientY - g.y0;
  if(g.tipo === "pulsar"){ if(Math.hypot(dx, dy) > 8) cancelarPulsacion(); return; }
  const dt = dx / M.pps;
  P.clips = JSON.parse(g.foto);
  const c = clip(g.c.id), o = g.orig, m = MED[c.origen] || {}, conMaterial = (c.tipo === "video" || c.tipo === "audio") && !c.congelar && m.dur;
  if(g.tipo === "asa"){
    if(g.lado === "izq"){
      let d = dt;
      if(esBase(c)){
        d = clamp(d, conMaterial ? -o.entrada / o.velocidad : -Infinity, o.duracion - minDur());
        if(c.tipo === "imagen" || c.tipo === "texto" || c.congelar) d = Math.min(d, o.duracion - minDur());
        c.duracion = o.duracion - d; if(conMaterial) c.entrada = o.entrada + d * o.velocidad;
        correr(c.pista, finClip(o), -d, c.id);
      }else{
        let ini = imanM(o.inicio + d, c.id); d = ini - o.inicio;
        const prev = Math.max(0, ...P.clips.filter(x => x.pista === c.pista && x.id !== c.id && finClip(x) <= o.inicio + EPS).map(finClip));
        d = clamp(d, prev - o.inicio, o.duracion - minDur());
        if(conMaterial) d = Math.max(d, -o.entrada / o.velocidad);
        c.inicio = o.inicio + d; c.duracion = o.duracion - d; if(conMaterial) c.entrada = o.entrada + d * o.velocidad;
      }
    }else{
      let fin = esBase(c) ? finClip(o) + dt : imanM(finClip(o) + dt, c.id);
      let dur = Math.max(minDur(), fin - o.inicio);
      if(conMaterial) dur = Math.min(dur, (m.dur - o.entrada) / o.velocidad);
      if(!esBase(c)){ const sig = Math.min(...P.clips.filter(x => x.pista === c.pista && x.id !== c.id && x.inicio >= finClip(o) - EPS).map(x => x.inicio), Infinity);
        dur = Math.min(dur, sig - o.inicio); }
      c.duracion = dur;
      if(esBase(c)) correr(c.pista, finClip(o), dur - o.duracion, c.id);
    }
  }else if(g.tipo === "mover"){
    if(esBase(c)){
      // Reordenar la pista principal: el clip va al lugar cuyo centro deja atrás el dedo.
      const resto = P.clips.filter(x => x.pista === c.pista && x.id !== c.id).sort((a, b) => a.inicio - b.inicio);
      const tDedo = o.inicio + o.duracion / 2 + dt;
      let i = resto.findIndex(x => x.inicio + x.duracion / 2 > tDedo); if(i < 0) i = resto.length;
      resto.splice(i, 0, c); g.orden = resto.map(x => x.id);
      c.inicio = Math.max(0, o.inicio + dt);
    }else{
      c.inicio = Math.max(0, imanM(o.inicio + dt, c.id));
      const finSnap = imanM(c.inicio + c.duracion, c.id); if(Math.abs(finSnap - (c.inicio + c.duracion)) > EPS && Math.abs(finSnap - (c.inicio + c.duracion)) < 10 / M.pps) c.inicio = finSnap - c.duracion;
    }
  }
  g.movio = true;
  pintarLineaM(); const e = document.querySelector(`.m-clip[data-id="${c.id}"]`); if(e && g.tipo === "mover") e.classList.add("levantado");
  Cuadros.vaciar(); if(g.tipo === "asa"){ irA(g.lado === "izq" && !esBase(c) ? c.inicio : g.lado === "izq" ? c.inicio : finClip(c) - 1 / P.fps); }
}
function alSoltar(ev){
  const g = M.gesto; clearTimeout(temporizador);
  if(!g || ev.pointerId !== g.id){ return; }
  M.gesto = null;
  if(g.tipo === "pulsar"){
    const corto = performance.now() - g.t0 < 400 && Math.hypot(ev.clientX - g.x0, ev.clientY - g.y0) < 8;
    if(!corto) return;
    const u = g.objetivo.closest && g.objetivo.closest("[data-union]"), ag = g.objetivo.closest && g.objetivo.closest("[data-agregar]");
    if(u){ const b = clip(u.dataset.union); if(b) hojaTransicion(b); return; }
    if(ag){ M.grupo = "audio"; hojaBanco("audio"); pintarBarra(); return; }
    if(g.c){ U.sel = U.sel.has(g.c.id) && U.sel.size === 1 ? new Set() : new Set([g.c.id]); }
    else U.sel = new Set();
    pintarLinea(); pintarPropiedades(); pedirCuadro(); return;
  }
  if(g.tipo === "mover" && g.orden && esBase(clip(g.c.id))){
    // Reordenar: se reacomoda la pista principal en el nuevo orden, desde donde empezaba.
    const inicio0 = Math.min(...JSON.parse(g.foto).filter(x => x.pista === g.c.pista).map(x => x.inicio));
    let t = inicio0; for(const id of g.orden){ const x = clip(id); x.inicio = t; t += x.duracion; }
    clip(g.orden[0]).transicion = null;   // el primero ya no tiene con quién fundirse
  }else if(g.tipo === "mover"){
    const c = clip(g.c.id); c.inicio = libreDesde(c.pista, c.inicio, c.duracion, c.id);
  }
  if(g.movio) cambio(); else pintarLineaM();
}
function alCancelar(ev){ const g = M.gesto; clearTimeout(temporizador); if(!g) return;
  M.gesto = null; if(g.foto && g.movio){ P.clips = JSON.parse(g.foto); pintarLineaM(); pedirCuadro(); } }

/* ====================================================================================================
   Barra de herramientas
   ==================================================================================================== */
const RAIZ = () => [
  {et:"Ediciones", ic:"cortar", fn:() => { const c = clipParaHerramienta(); if(c){ pintarLinea(); pintarPropiedades(); } }},
  {et:"Audio", ic:"musica", fn:() => { M.grupo = "audio"; pintarBarra(); }},
  {et:"Texto", ic:"texto", fn:() => { M.grupo = "texto"; pintarBarra(); }},
  {et:"Superposición", ic:"capas", fn:() => hojaBanco("superposicion")},
  {et:"Efectos", ic:"m-efectos", fn:() => { const c = clipParaHerramienta(["video", "imagen"]); if(c){ pintarLinea(); hojaEfectos(c); } }},
  {et:"Relación de aspecto", ic:"m-relacion", fn:hojaAspecto},
  {et:"Filtros", ic:"m-filtros", fn:() => { const c = clipParaHerramienta(["video", "imagen"]); if(c){ pintarLinea(); hojaColor(c, "filtros"); } }},
  {et:"Ajustar", ic:"ajustes", fn:() => { const c = clipParaHerramienta(["video", "imagen"]); if(c){ pintarLinea(); hojaColor(c, "ajustar"); } }},
  {et:"Stickers", ic:"m-sticker", fn:hojaStickers},
  {et:"Fondo", ic:"fondo", fn:hojaFondo},
];
const GRUPOS = {
  audio:() => [
    {et:"Sonidos", ic:"musica", fn:() => hojaBanco("audio")},
    {et:"Extraer", ic:"m-extraer", fn:() => hojaBanco("extraer")},
    {et:"Grabar", ic:"m-mic", fn:hojaGrabar},
  ],
  texto:() => [
    {et:"Agregar texto", ic:"texto", fn:() => nuevoTexto("libre")},
    {et:"Plantillas de texto", ic:"plantillas", fn:hojaPlantillasTexto},
    {et:"Subtítulos automáticos", ic:"subtitulos", fn:hojaSubtitulos},
    {et:"Stickers", ic:"m-sticker", fn:hojaStickers},
  ],
};
function barraClip(c){
  const vid = c.tipo === "video", vis = visual(c), son = c.tipo === "video" || c.tipo === "audio";
  const prev = esBase(c) && P.clips.some(x => x.pista === c.pista && Math.abs(finClip(x) - c.inicio) < CONTIGUO_M);
  if(c.tipo === "texto") return [
    {et:"Editar", ic:"pluma", fn:() => hojaTexto(c, "plantillas")},
    {et:"Estilo", ic:"paleta", fn:() => hojaTexto(c, "estilo")},
    {et:"Animaciones", ic:"m-animacion", fn:() => hojaAnimaciones(c)},
    {et:"Dividir", ic:"m-dividir", fn:dividir},
    {et:"Duplicar", ic:"copiar", fn:() => duplicar(c)},
    {et:"Eliminar", ic:"papelera", fn:() => eliminar(c)},
  ];
  return [
    {et:"Dividir", ic:"m-dividir", fn:dividir},
    son && !c.congelar && {et:"Velocidad", ic:"m-velocidad", fn:() => hojaVelocidad(c)},
    vis && {et:"Animaciones", ic:"m-animacion", fn:() => hojaAnimaciones(c)},
    vis && {et:"Efectos", ic:"m-efectos", fn:() => hojaEfectos(c)},
    {et:"Eliminar", ic:"papelera", fn:() => eliminar(c)},
    vis && {et:"Transformación", ic:"recorte", fn:() => hojaTransformar(c)},
    vis && {et:"Ajustar", ic:"ajustes", fn:() => hojaColor(c, "ajustar")},
    vis && {et:"Filtros", ic:"m-filtros", fn:() => hojaColor(c, "filtros")},
    son && {et:"Volumen", ic:"volumen", fn:() => hojaVolumen(c)},
    son && {et:"Fundidos", ic:"m-fundidos", fn:() => hojaFundidos(c)},
    vis && {et:"Opacidad", ic:"m-opacidad", fn:() => hojaOpacidad(c)},
    vis && {et:"Movimiento", ic:"m-movimiento", fn:() => hojaMovimiento(c)},
    prev && {et:"Transición", ic:"m-transicion", fn:() => hojaTransicion(c)},
    vid && {et:"Revertir", ic:"m-revertir", on:!!c.invertir, fn:() => revertir(c)},
    vid && {et:"Congelar", ic:"m-congelar", fn:() => congelar(c)},
    {et:"Duplicar", ic:"copiar", fn:() => duplicar(c)},
    conMedio(c) && {et:"Sustituir", ic:"m-sustituir", fn:() => hojaBanco("sustituir")},
    vid && !c.congelar && {et:"Extraer audio", ic:"m-extraer", fn:() => extraerAudio(c)},
    son && {et:c.silencio ? "Activar sonido" : "Silenciar", ic:c.silencio ? "volumen" : "silencio", on:!!c.silencio, fn:() => { c.silencio = !c.silencio; cambio(); }},
    c.tipo === "audio" && {et:"Bajar con voz", ic:"m-fundidos", on:!!c.ducking, fn:() => { c.ducking = !c.ducking; toast(c.ducking ? "La música bajará cuando haya voz" : "Sin bajar con la voz"); cambio(); }},
    vis && {et:c.encaje === "contener" ? "Llenar" : "Encajar", ic:"m-encaje", fn:() => { c.encaje = c.encaje === "contener" ? "cubrir" : "contener"; cambio(); }},
  ].filter(Boolean);
}
function pintarBarra(){
  if(!M.on) return;
  const c = elegido();
  const items = c ? barraClip(c) : M.grupo && GRUPOS[M.grupo] ? GRUPOS[M.grupo]() : RAIZ();
  $("#m-volver").style.display = c || M.grupo ? "" : "none";
  $("#m-herr").innerHTML = items.map((it, i) => `<button class="m-h${it.on ? " on" : ""}" data-i="${i}">${ic(it.ic)}<span>${esc(it.et)}</span></button>`).join("");
  $$("#m-herr .m-h").forEach(b => b.onclick = () => { const it = items[+b.dataset.i]; if(it && it.fn) it.fn(); });
  const clave = c ? "clip:" + c.tipo : M.grupo || "raiz";
  if(M.ultimaBarra !== clave){ $("#m-herr").scrollLeft = 0; M.ultimaBarra = clave; }
}

/* ---------- acciones directas ---------- */
function eliminar(c){ U.sel = new Set([c.id]); borrar(esBase(c)); }
function duplicar(c){
  const d = JSON.parse(JSON.stringify(c)); d.id = uid();
  if(esBase(c)){ correr(c.pista, finClip(c), c.duracion); d.inicio = finClip(c); d.transicion = null; }
  else d.inicio = libreDesde(c.pista, finClip(c), c.duracion, null);
  P.clips.push(d); U.sel = new Set([d.id]); toast("Duplicado"); cambio();
}
function revertir(c){
  c.invertir = !c.invertir; if(c.invertir) c.congelar = false;
  const tramo = c.duracion * c.velocidad;
  toast(c.invertir ? (tramo > 60 ? "Revertido en la vista; al exportar, solo tramos de hasta 60 s" : "El clip va de atrás hacia adelante (sin sonido en la vista previa)") : "El clip vuelve a su sentido");
  cambio();
}
/* Congelar (CapCut): en el cabezal, el clip se parte y entra un cuadro quieto de 3 s; lo que sigue se corre. */
function congelar(c){
  const t = U.t, dentro = t > c.inicio + 1 / P.fps && t < finClip(c) - 1 / P.fps;
  const local = dentro ? t - c.inicio : 0, en = dentro ? t : c.inicio;
  const fuente = c.entrada + local * c.velocidad;
  if(dentro) partirEn(c, t);
  const dur = 3;
  if(esBase(c)) correr(c.pista, en, dur); else abrirHueco(c.pista, en, dur);
  const f = clipBase("video", {pista:c.pista, origen:c.origen, nombre:(c.nombre || "") + " (congelado)", inicio:en, duracion:dur,
    entrada:fuente, congelar:true, silencio:true, encaje:c.encaje, recorte:{...c.recorte}, giro:c.giro, espejo:c.espejo ? {...c.espejo} : undefined,
    rotacion:c.rotacion, ajustes:{...c.ajustes}, kb:{ini:interpolarKb(c, clamp(local / Math.max(c.duracion, EPS), 0, 1)), fin:interpolarKb(c, clamp(local / Math.max(c.duracion, EPS), 0, 1))}});
  P.clips.push(f); U.sel = new Set([f.id]); toast("Cuadro congelado de 3 s"); cambio();
}
function extraerAudio(c){
  const pid = primeraPista("audio");
  const t = libreDesde(pid, c.inicio, c.duracion);
  const a = clipBase("audio", {pista:pid, origen:c.origen, nombre:(c.nombre || (MED[c.origen] || {}).nombre || "Audio") + " (audio)", inicio:t,
    duracion:c.duracion, entrada:c.entrada, velocidad:c.velocidad, volumen:c.volumen});
  if(Math.abs(t - c.inicio) > EPS) toast("La pista de audio estaba ocupada: el audio quedó después");
  c.silencio = true; P.clips.push(a); onda(c.origen); U.sel = new Set([a.id]); toast("Audio extraído a su pista; el video quedó en silencio"); cambio();
}
function nuevoTexto(estilo){
  const pid = primeraPista("texto");
  const t = libreDesde(pid, U.t, 3);
  const c = clipBase("texto", {pista:pid, inicio:t, duracion:3, texto:{estilo, contenido:"", x:0.5, y:estilo === "subtitulo" ? 0.78 : estilo === "rotulo" ? 0.82 : 0.5}});
  if(estilo === "rotulo"){ c.texto.x = 0.08; c.texto.alinear = "izq"; }
  P.clips.push(c); U.sel = new Set([c.id]); cambio(); hojaTexto(c, "plantillas", true);
}

/* ====================================================================================================
   Paneles inferiores (hojas)
   ==================================================================================================== */
/* abrirHoja({titulo, html, alAbrir(cuerpo), izq:{texto, ic, fn}, pantalla, banco, repintar, alCerrar}) */
function abrirHoja(o){
  cerrarHoja(false);
  M.hoja = o;
  const h = $("#m-hoja");
  h.classList.toggle("pantalla", !!o.pantalla);
  h.innerHTML = (o.arriba || "") + `<div class="m-hoja-cuerpo" id="m-hoja-c">${o.html || ""}</div>` + (o.sinPie ? "" : `<div class="m-hoja-pie">
    <span class="izq">${o.izq ? `<button class="m-enlace" id="m-hoja-izq">${ic(o.izq.ic || "refrescar")}${esc(o.izq.texto)}</button>` : ""}</span>
    <b>${esc(o.titulo || "")}</b>
    <span class="der"><button class="m-icono" id="m-hoja-ok" title="Listo">${ic("hecho")}</button></span></div>`);
  if(o.izq) $("#m-hoja-izq").onclick = o.izq.fn;
  if($("#m-hoja-ok")) $("#m-hoja-ok").onclick = () => cerrarHoja(true);
  $("#m-hoja-fondo").classList.add("on");
  void h.offsetHeight; h.classList.add("on");   // reflujo forzado: la transición corre sin esperar un cuadro
  o.repintar = o.repintar || (() => { if(o.pintar) o.pintar(h.querySelector("#m-hoja-c")); });
  if(o.pintar) o.pintar(h.querySelector("#m-hoja-c"));
  if(o.alAbrir) o.alAbrir(h);
}
function cerrarHoja(confirmar){
  const o = M.hoja; if(!o) return;
  M.hoja = null;
  const h = $("#m-hoja"); h.classList.remove("on"); $("#m-hoja-fondo").classList.remove("on");
  if(o.alCerrar) try{ o.alCerrar(confirmar); }catch(e){ console.error(e); }
  if(o.sucio) cambio();
  setTimeout(() => { if(!M.hoja){ h.innerHTML = ""; h.classList.remove("pantalla"); } }, 240);
  pintarBarra();
}
/* Un deslizador grande enlazado a una función; vivo al mover (sin historial) y una marca al soltar. */
function control(id, etiqueta, min, max, paso, valor, fmt){
  return `<div class="m-control"><label for="${id}">${etiqueta}</label><input type="range" id="${id}" min="${min}" max="${max}" step="${paso}" value="${valor}"><output id="${id}-o">${fmt ? fmt(valor) : valor}</output></div>`;
}
function enlazar(id, fmt, vivo, fin){
  const el = document.getElementById(id); if(!el) return;
  const o = document.getElementById(id + "-o");
  const pinta = () => { el.style.setProperty("--valor", ((el.value - el.min) / (el.max - el.min) * 100) + "%"); if(o) o.textContent = fmt ? fmt(+el.value) : el.value; };
  pinta();
  el.oninput = () => { vivo(+el.value); pinta(); Cuadros.vaciar(); pedirCuadro(); };
  el.onchange = () => { if(fin) fin(+el.value); else cambio({sinProps:true}); };
}
const pestanas = (lista, actual) => `<div class="m-pestanas">${lista.map(([k, t]) => `<button data-pest="${k}"${k === actual ? ' class="on"' : ""}>${esc(t)}</button>`).join("")}</div>`;
function alPestanas(cuerpo, fn){ cuerpo.querySelectorAll("[data-pest]").forEach(b => b.onclick = () => fn(b.dataset.pest)); }

/* ---------- Velocidad: regla logarítmica 0,1× a 10× (como CapCut) ---------- */
const velDeX = x => 0.1 * Math.pow(100, x / 1000), xDeVel = v => Math.round(1000 * Math.log(v / 0.1) / Math.log(100));
function hojaVelocidad(c){
  const tramo = c.duracion * c.velocidad;
  const fija = v => { const antes = c.duracion; aplicarPropiedad(c, "velocidad", v); if(esBase(c)) correr(c.pista, c.inicio + antes, c.duracion - antes, c.id); };
  abrirHoja({titulo:"Velocidad", izq:{texto:"Restablecer", fn:() => { fija(1); M.hoja.sucio = true; M.hoja.repintar(); pintarLineaM(); }},
    pintar:cu => {
      cu.innerHTML = `<div class="m-dura-vel">Duración: <b>${seg1(tramo)}</b> → <b id="m-vel-dur">${seg1(c.duracion)}</b></div>
        <div class="m-regla-vel"><input type="range" id="m-vel" min="0" max="1000" step="1" value="${xDeVel(c.velocidad)}">
        <div class="marcas">${[0.1, 0.5, 1, 2, 5, 10].map(v => `<span style="left:${xDeVel(v) / 10}%">${String(v).replace(".", ",")}×</span>`).join("")}</div></div>
        <div class="m-chips" style="justify-content:center">${[0.5, 1, 1.5, 2, 3].map(v => `<button class="m-chip${Math.abs(c.velocidad - v) < 0.01 ? " on" : ""}" data-v="${v}">${String(v).replace(".", ",")}×</button>`).join("")}</div>
        <p class="m-sub">El tono de la voz se conserva. <b id="m-vel-v">${c.velocidad.toFixed(2).replace(".", ",")}×</b></p>`;
      const el = cu.querySelector("#m-vel");
      const pinta = () => { cu.querySelector("#m-vel-dur").textContent = seg1(c.duracion); cu.querySelector("#m-vel-v").textContent = c.velocidad.toFixed(2).replace(".", ",") + "×"; };
      el.oninput = () => { let v = velDeX(+el.value); for(const r of [0.5, 1, 2, 5]) if(Math.abs(v - r) / r < 0.04) v = r; fija(+v.toFixed(2)); pinta(); pintarLineaM(); pedirCuadro(); };
      el.onchange = () => cambio({sinProps:true});
      cu.querySelectorAll("[data-v]").forEach(b => b.onclick = () => { fija(+b.dataset.v); cambio({sinProps:true}); M.hoja.repintar(); });
    }});
}
/* ---------- Volumen y fundidos de audio ---------- */
function hojaVolumen(c){
  abrirHoja({titulo:"Volumen", pintar:cu => {
    cu.innerHTML = control("m-volumen", "Volumen", 0, 1000, 1, Math.round(c.volumen * 100), v => v + " %") +
      `<p class="m-sub">100 % es el sonido original; hasta 1000 % para una voz baja.</p>`;
    enlazar("m-volumen", v => v + " %", v => { c.volumen = v / 100; Mezcla.aplicarTodo(); sincronizar(U.t, U.reproduciendo); });
  }});
}
function hojaFundidos(c){
  const max = Math.max(0.1, Math.min(10, c.duracion / 2));
  abrirHoja({titulo:"Fundidos", pintar:cu => {
    cu.innerHTML = control("m-fi", "Entrada", 0, max, 0.1, c.fundido_entrada || 0, seg1) + control("m-fo", "Salida", 0, max, 0.1, c.fundido_salida || 0, seg1);
    enlazar("m-fi", seg1, v => c.fundido_entrada = v); enlazar("m-fo", seg1, v => c.fundido_salida = v);
  }});
}
function hojaOpacidad(c){
  abrirHoja({titulo:"Opacidad", pintar:cu => {
    cu.innerHTML = control("m-op", "Opacidad", 0, 100, 1, Math.round((c.opacidad ?? 1) * 100), v => v + " %");
    enlazar("m-op", v => v + " %", v => c.opacidad = v / 100);
  }});
}
/* ---------- Animaciones (entrada, salida, combinado) ---------- */
const DEMO = {fundido:"m-fundido", deslizar_izq:"m-izq", deslizar_der:"m-der", deslizar_arriba:"m-arriba", deslizar_abajo:"m-abajo", acercar:"m-acercar", alejar:"m-alejar"};
function hojaAnimaciones(c){
  M.pestana.anim = M.pestana.anim || "entrada";
  abrirHoja({titulo:"", pintar:cu => {
    const lado = M.pestana.anim, an = c.anim || {};
    const actual = lado === "combinado" ? (an.entrada && an.salida && an.entrada.tipo === an.salida.tipo ? an.entrada.tipo : "") : (an[lado] || {}).tipo || "";
    const d = lado === "combinado" ? (an.entrada || {}).dur : (an[lado] || {}).dur;
    cu.innerHTML = pestanas([["entrada", "Entrada"], ["salida", "Salida"], ["combinado", "Combinado"]], lado) +
      `<div class="m-rejilla">${[["", "Ninguna"], ...ANIMACIONES].map(([v, t]) => `<button class="m-celda${v === actual ? " on" : ""}" data-a="${v}">
        <span class="m-muestra">${v ? `<i class="demo" style="--anim:${DEMO[v]}"></i>` : ic("cerrar")}</span>${esc(t)}</button>`).join("")}</div>
      ${actual ? control("m-an-dur", "Duración", 0.1, Math.max(0.2, Math.min(5, c.duracion)), 0.1, d || 0.5, seg1) : ""}`;
    alPestanas(cu, p => { M.pestana.anim = p; M.hoja.repintar(); });
    cu.querySelectorAll("[data-a]").forEach(b => b.onclick = () => {
      const v = b.dataset.a, lados = lado === "combinado" ? ["entrada", "salida"] : [lado];
      for(const l of lados) aplicarPropiedad(c, `anim.${l}.tipo`, v || null);
      irA(lado === "salida" ? Math.max(c.inicio, finClip(c) - ((c.anim || {}).salida || {dur:0.5}).dur - 0.05) : c.inicio);
      cambio({sinProps:true}); M.hoja.repintar();
      if(v && !U.reproduciendo) previsualizar(c, lado);
    });
    enlazar("m-an-dur", seg1, v => { for(const l of lado === "combinado" ? ["entrada", "salida"] : [lado]) if(c.anim && c.anim[l]) c.anim[l].dur = v; });
  }});
}
/* Reproduce el tramo animado para verlo (como la vista previa de CapCut al tocar una animación). */
function previsualizar(c, lado){
  const an = c.anim || {}, d = lado === "salida" ? (an.salida || {}).dur : (an.entrada || {}).dur || 0.5;
  const desde = lado === "salida" ? Math.max(c.inicio, finClip(c) - d - 0.2) : c.inicio;
  irA(desde); reproducir(1);
  setTimeout(() => { if(U.reproduciendo) pausar(); }, (d + 0.5) * 1000);
}
/* ---------- Efectos del clip (desenfoque, grano, viñeta) ---------- */
function hojaEfectos(c){
  const EF = [["", "Ninguno", "cerrar"], ["desenfoque", "Desenfoque", "m-opacidad"], ["grano", "Grano", "cuadricula"], ["vin", "Viñeta", "zonas"]];
  const valor = k => k === "vin" ? +((c.ajustes || {}).vin || 0) : +((c.efectos || {})[k] || 0);
  M.pestana.ef = M.pestana.ef || "desenfoque";
  abrirHoja({titulo:"Efectos", pintar:cu => {
    const k = M.pestana.ef;
    cu.innerHTML = `<div class="m-rejilla">${EF.map(([v, t, i]) => `<button class="m-celda${v === k ? " on" : ""}" data-e="${v}">
      <span class="m-muestra">${ic(i)}${v && valor(v) > 0 ? `<span style="position:absolute;right:4px;top:4px;width:8px;height:8px;border-radius:50%;background:var(--est-acento-linea)"></span>` : ""}</span>${esc(t)}</button>`).join("")}</div>
      ${k ? control("m-ef", "Intensidad", 0, 100, 1, valor(k), v => Math.round(v)) : ""}`;
    cu.querySelectorAll("[data-e]").forEach(b => b.onclick = () => {
      if(!b.dataset.e){ delete c.efectos; if(c.ajustes) c.ajustes.vin = 0; cambio({sinProps:true}); M.pestana.ef = ""; }
      else M.pestana.ef = b.dataset.e;
      M.hoja.repintar(); });
    enlazar("m-ef", v => Math.round(v), v => { if(k === "vin") fijar(c, "ajustes.vin", v); else fijar(c, "efectos." + k, v); });
  }});
}
/* ---------- Color: Filtros (preajustes con intensidad) y Ajustar (círculos con un deslizador) ---------- */
const FILTROS = [
  ["", "Original", {}], ["vivido", "Vívido", {sat:140, ct:110}], ["calido", "Cálido", {temp:45, sat:110}], ["frio", "Frío", {temp:-45, sat:95}],
  ["byn", "Blanco y negro", {sat:0, ct:115}], ["retro", "Retro", {sat:75, temp:30, ct:90, vin:40}], ["cine", "Cine", {ct:120, sat:85, temp:-15, vin:35}],
  ["suave", "Suave", {ct:85, br:108, sat:90}], ["dramatico", "Dramático", {ct:135, sat:80, vin:60, br:95}], ["noche", "Noche", {br:85, temp:-35, sat:70}],
  ["atardecer", "Atardecer", {temp:70, sat:125, br:104}], ["mate", "Mate", {ct:80, sat:85, br:106}],
];
const NEUTRO = {br:100, ct:100, sat:100, temp:0, vin:0};
function aplicarFiltro(c, clave, k){
  const f = FILTROS.find(x => x[0] === clave) || FILTROS[0], aj = c.ajustes = Object.assign({}, NEUTRO, c.ajustes);
  for(const key of Object.keys(NEUTRO)) aj[key] = Math.round(NEUTRO[key] + ((f[2][key] ?? NEUTRO[key]) - NEUTRO[key]) * k);
  if(clave) c.filtro = {nombre:clave, intensidad:k}; else delete c.filtro;
}
const filtroCss = aj => `brightness(${1 + ((aj.br ?? 100) - 100) / 100}) contrast(${(aj.ct ?? 100) / 100}) saturate(${(aj.sat ?? 100) / 100})${filtroTemp(aj.temp)}`;
const AJUSTES = [["br", "Brillo", "fondo", 50, 150, 100], ["ct", "Contraste", "m-filtros", 50, 150, 100], ["sat", "Saturación", "m-opacidad", 0, 200, 100],
  ["temp", "Temperatura", "m-efectos", -100, 100, 0], ["vin", "Viñeta", "zonas", 0, 100, 0]];
function hojaColor(c, pestana){
  M.pestana.color = pestana || M.pestana.color || "filtros"; M.pestana.aj = M.pestana.aj || "br";
  const muestra = api("/api/fotograma?origen=" + encodeURIComponent(c.origen) + "&t=" + (c.tipo === "video" ? (c.entrada + clamp(U.t - c.inicio, 0, c.duracion) * c.velocidad).toFixed(1) : "0") + "&alto=96");
  const src = c.tipo === "imagen" ? miniatura(c.origen) : muestra;
  abrirHoja({titulo:"", izq:{texto:"Aplicar a todo", ic:"capas", fn:() => {
      const n = P.clips.filter(x => visual(x) && x.id !== c.id).map(x => { x.ajustes = {...c.ajustes}; if(c.filtro) x.filtro = {...c.filtro}; else delete x.filtro; }).length;
      toast(n ? "Color aplicado a " + n + " clip" + (n > 1 ? "s" : "") + " más" : "No hay otros clips"); cambio({sinProps:true}); }},
    pintar:cu => {
      const p = M.pestana.color;
      let html = pestanas([["filtros", "Filtros"], ["ajustar", "Ajustar"]], p);
      if(p === "filtros"){
        const f = c.filtro || {};
        html += `<div class="m-rejilla">${FILTROS.map(([k, t, aj]) => `<button class="m-celda${(f.nombre || "") === k ? " on" : ""}" data-f="${k}">
          <span class="m-muestra"><img alt="" src="${esc(src)}" style="filter:${filtroCss(Object.assign({}, NEUTRO, aj))}"></span>${esc(t)}</button>`).join("")}</div>
          ${f.nombre ? control("m-f-int", "Intensidad", 0, 100, 1, Math.round((f.intensidad ?? 1) * 100), v => v) : ""}`;
      }else{
        const aj = Object.assign({}, NEUTRO, c.ajustes), sel = AJUSTES.find(a => a[0] === M.pestana.aj);
        html += `<div class="m-circulos">${AJUSTES.map(([k, t, i, , , d]) => `<button class="m-circulo${k === sel[0] ? " on" : ""}${aj[k] !== d ? " cambiado" : ""}" data-aj="${k}"><span class="c">${ic(i)}</span>${t}</button>`).join("")}</div>
          ${control("m-aj", sel[1], sel[3], sel[4], 1, aj[sel[0]], v => (sel[5] === 100 ? Math.round(v - 100) : Math.round(v)))}
          <button class="m-enlace" id="m-aj-reset">${ic("refrescar")}Restablecer</button>`;
      }
      cu.innerHTML = html;
      alPestanas(cu, k => { M.pestana.color = k; M.hoja.repintar(); });
      cu.querySelectorAll("[data-f]").forEach(b => b.onclick = () => { aplicarFiltro(c, b.dataset.f, b.dataset.f ? ((c.filtro || {}).intensidad ?? 1) : 0); cambio({sinProps:true}); M.hoja.repintar(); });
      enlazar("m-f-int", v => v, v => aplicarFiltro(c, (c.filtro || {}).nombre, v / 100));
      cu.querySelectorAll("[data-aj]").forEach(b => b.onclick = () => { M.pestana.aj = b.dataset.aj; M.hoja.repintar(); });
      const sel = AJUSTES.find(a => a[0] === M.pestana.aj);
      enlazar("m-aj", v => (sel[5] === 100 ? Math.round(v - 100) : Math.round(v)), v => { c.ajustes = Object.assign({}, NEUTRO, c.ajustes, {[sel[0]]:v}); },
        () => { cambio({sinProps:true}); M.hoja.repintar(); });
      const r = cu.querySelector("#m-aj-reset"); if(r) r.onclick = () => { c.ajustes = {...NEUTRO}; delete c.filtro; cambio({sinProps:true}); M.hoja.repintar(); };
    }});
}
/* ---------- Transformación: girar, reflejar, voltear, rotar y recortar ---------- */
function hojaTransformar(c){
  abrirHoja({titulo:"Transformación", izq:{texto:"Restablecer", fn:() => { delete c.giro; delete c.espejo; delete c.rotacion; c.recorte = {x:0, y:0, w:1, h:1}; cambio({sinProps:true}); M.hoja.repintar(); }},
    pintar:cu => {
      cu.innerHTML = `<div class="m-circulos" style="justify-content:space-around">
        <button class="m-circulo" id="m-tf-girar"><span class="c">${ic("m-girar")}</span>Girar 90°</button>
        <button class="m-circulo${c.espejo && c.espejo.h ? " on" : ""}" id="m-tf-h"><span class="c">${ic("m-reflejar")}</span>Reflejar</button>
        <button class="m-circulo${c.espejo && c.espejo.v ? " on" : ""}" id="m-tf-v"><span class="c">${ic("m-voltear")}</span>Voltear</button>
        <button class="m-circulo" id="m-tf-rec"><span class="c">${ic("recorte")}</span>Recortar</button></div>
        ${control("m-rot", "Rotar", -180, 180, 1, +c.rotacion || 0, v => Math.round(v) + "°")}
        <p class="m-sub">También con dos dedos en el visor: pellizca para escalar y gira para rotar.</p>`;
      cu.querySelector("#m-tf-girar").onclick = () => { c.giro = (giroDe(c) + 90) % 360; cambio({sinProps:true}); };
      cu.querySelector("#m-tf-h").onclick = () => { c.espejo = {...(c.espejo || {}), h:!(c.espejo || {}).h}; cambio({sinProps:true}); M.hoja.repintar(); };
      cu.querySelector("#m-tf-v").onclick = () => { c.espejo = {...(c.espejo || {}), v:!(c.espejo || {}).v}; cambio({sinProps:true}); M.hoja.repintar(); };
      cu.querySelector("#m-tf-rec").onclick = () => hojaRecorte(c);
      enlazar("m-rot", v => Math.round(v) + "°", v => { c.rotacion = Math.abs(v) < 2 ? 0 : v; });
    }});
}
/* Recortar a pantalla completa: el cuadro del original con su marco y sus esquinas, y proporciones fijas. */
function hojaRecorte(c){
  const m = MED[c.origen] || {}, el = elemento(c);
  if(!m.w || !el){ toast("El medio aún no está listo"); return; }
  const r = {...(c.recorte || {x:0, y:0, w:1, h:1})}, previo = JSON.stringify(c.recorte);
  let prop = null;
  abrirHoja({pantalla:true, sinPie:true, titulo:"Recortar",
    arriba:`<div style="display:flex;align-items:center;height:52px;padding:0 8px"><button class="m-icono" id="m-rc-no">${ic("cerrar")}</button>
      <b style="flex:1;text-align:center;color:var(--est-texto)">Recortar</b><button class="m-icono" id="m-rc-si">${ic("hecho")}</button></div>
      <div id="m-recorte"><canvas></canvas><div class="marco"><i class="esq a" data-e="a"></i><i class="esq b" data-e="b"></i><i class="esq c" data-e="c"></i><i class="esq d" data-e="d"></i></div></div>`,
    html:`<div class="m-chips">${[["", "Libre"], ["9:16", "9:16"], ["16:9", "16:9"], ["1:1", "1:1"], ["4:3", "4:3"], ["3:4", "3:4"], ["proy", "Como el video"]].map(([k, t]) =>
      `<button class="m-chip${k === "" ? " on" : ""}" data-p="${k}">${t}</button>`).join("")}</div>
      <button class="m-enlace" id="m-rc-reset">${ic("refrescar")}Restablecer</button>`,
    alAbrir:h => {
      const caja = h.querySelector("#m-recorte"), cv = caja.querySelector("canvas"), marco = caja.querySelector(".marco");
      h.querySelector("#m-hoja-c").style.flex = "none";
      const k = Math.min((caja.clientWidth - 32) / m.w, (caja.clientHeight - 32) / m.h);
      cv.width = Math.round(m.w * k); cv.height = Math.round(m.h * k);
      try{ cv.getContext("2d").drawImage(el, 0, 0, cv.width, cv.height); }catch(_){ }
      const ox = () => cv.offsetLeft, oy = () => cv.offsetTop;
      const pinta = () => { marco.style.left = ox() + r.x * cv.width + "px"; marco.style.top = oy() + r.y * cv.height + "px";
        marco.style.width = r.w * cv.width + "px"; marco.style.height = r.h * cv.height + "px"; };
      pinta();
      const fijarProp = k2 => { prop = k2 === "proy" ? P.ancho / P.alto : k2 ? (([a, b]) => a / b)(k2.split(":").map(Number)) : null;
        if(prop){ const pr = prop * m.h / m.w; let w = r.w, hh = w / pr; if(hh > 1){ hh = 1; w = hh * pr; } if(w > 1){ w = 1; hh = w / pr; }
          r.x = clamp(r.x + (r.w - w) / 2, 0, 1 - w); r.y = clamp(r.y + (r.h - hh) / 2, 0, 1 - hh); r.w = w; r.h = hh; } pinta(); };
      h.querySelectorAll("[data-p]").forEach(b => b.onclick = () => { h.querySelectorAll("[data-p]").forEach(x => x.classList.toggle("on", x === b)); fijarProp(b.dataset.p); });
      h.querySelector("#m-rc-reset").onclick = () => { Object.assign(r, {x:0, y:0, w:1, h:1}); fijarProp(null); };
      let arr = null;
      caja.onpointerdown = ev => { const e = ev.target.dataset.e; arr = {e, x:ev.clientX, y:ev.clientY, r:{...r}}; caja.setPointerCapture(ev.pointerId); };
      caja.onpointermove = ev => { if(!arr) return; const dx = (ev.clientX - arr.x) / cv.width, dy = (ev.clientY - arr.y) / cv.height, o = arr.r, MIN = 0.08;
        if(!arr.e){ r.x = clamp(o.x + dx, 0, 1 - o.w); r.y = clamp(o.y + dy, 0, 1 - o.h); }
        else{ let x0 = o.x, y0 = o.y, x1 = o.x + o.w, y1 = o.y + o.h;
          if("ac".includes(arr.e)) x0 = clamp(x0 + dx, 0, x1 - MIN); else x1 = clamp(x1 + dx, x0 + MIN, 1);
          if("ab".includes(arr.e)) y0 = clamp(y0 + dy, 0, y1 - MIN); else y1 = clamp(y1 + dy, y0 + MIN, 1);
          if(prop){ const pr = prop * m.h / m.w; const w = x1 - x0, hh = w / pr;
            if("ab".includes(arr.e)) y0 = Math.max(0, y1 - hh); else y1 = Math.min(1, y0 + hh); }
          r.x = x0; r.y = y0; r.w = x1 - x0; r.h = y1 - y0; }
        pinta(); };
      caja.onpointerup = () => { arr = null; };
      h.querySelector("#m-rc-no").onclick = () => { c.recorte = JSON.parse(previo); cerrarHoja(false); };
      h.querySelector("#m-rc-si").onclick = () => { c.recorte = {x:+r.x.toFixed(4), y:+r.y.toFixed(4), w:+r.w.toFixed(4), h:+r.h.toFixed(4)}; cambio({sinProps:true}); cerrarHoja(false); };
    }});
}
/* ---------- Movimiento (Ken Burns) ---------- */
function hojaMovimiento(c){
  const P0 = {escala:1, x:0, y:0};
  const OP = [["quieto", "Sin movimiento", [P0, P0]], ["acercar", "Acercar lento", [P0, {escala:1.15, x:0, y:0}]], ["alejar", "Alejar lento", [{escala:1.15, x:0, y:0}, P0]],
    ["der", "Paneo a la derecha", [{escala:1.15, x:-0.05, y:0}, {escala:1.15, x:0.05, y:0}]], ["izq", "Paneo a la izquierda", [{escala:1.15, x:0.05, y:0}, {escala:1.15, x:-0.05, y:0}]],
    ["subir", "Subir", [{escala:1.15, x:0, y:0.05}, {escala:1.15, x:0, y:-0.05}]]];
  const actual = OP.find(o => JSON.stringify(o[2]) === JSON.stringify([c.kb.ini, c.kb.fin]));
  abrirHoja({titulo:"Movimiento", pintar:cu => {
    cu.innerHTML = `<div class="m-chips" style="flex-wrap:wrap">${OP.map(([k, t]) => `<button class="m-chip${actual && actual[0] === k ? " on" : ""}" data-k="${k}">${t}</button>`).join("")}</div>
      <p class="m-sub">Para un movimiento propio: pon el cabezal al inicio o al final del clip, toca ◇ y mueve o pellizca el video en el visor.</p>`;
    cu.querySelectorAll("[data-k]").forEach(b => b.onclick = () => { const o = OP.find(x => x[0] === b.dataset.k);
      c.kb = {ini:{...o[2][0]}, fin:{...o[2][1]}}; cambio({sinProps:true}); M.hoja.repintar(); });
  }});
}
/* ---------- Transición (en la unión con el clip anterior) ---------- */
const TRANS = [["", "Ninguna", "cerrar"], ["fundido", "Fundido cruzado", "m-filtros"], ["negro", "Fundido a negro", "ojo-cerrado"], ["deslizar", "Deslizar", "flecha-arriba"], ["barrido", "Barrido", "m-dividir"]];
function hojaTransicion(b){
  U.sel = new Set([b.id]); pintarLineaM(); pintarBarra();
  abrirHoja({titulo:"", izq:{texto:"Aplicar a todo", ic:"capas", fn:() => {
      const lista = P.clips.filter(x => x.pista === b.pista).sort((x, y) => x.inicio - y.inicio); let n = 0;
      for(let i = 1; i < lista.length; i++) if(Math.abs(finClip(lista[i - 1]) - lista[i].inicio) < CONTIGUO_M){ lista[i].transicion = b.transicion ? {...b.transicion} : null; n++; }
      toast("Transición en " + n + " unión" + (n === 1 ? "" : "es")); cambio({sinProps:true}); }},
    pintar:cu => {
      const tr = b.transicion || {}, prev = P.clips.find(x => x.pista === b.pista && Math.abs(finClip(x) - b.inicio) < CONTIGUO_M);
      const max = Math.max(0.2, Math.min(3, b.duracion * 0.9, prev ? prev.duracion * 0.9 : 3));
      cu.innerHTML = `<div class="m-rejilla">${TRANS.map(([k, t, i]) => `<button class="m-celda${(tr.tipo || "") === k ? " on" : ""}" data-t="${k}"><span class="m-muestra">${ic(i)}</span>${t}</button>`).join("")}</div>
        ${tr.tipo ? control("m-tr-dur", "Duración", 0.1, max, 0.1, Math.min(tr.dur || 0.5, max), seg1) : ""}`;
      cu.querySelectorAll("[data-t]").forEach(x => x.onclick = () => { b.transicion = x.dataset.t ? {tipo:x.dataset.t, dur:Math.min((tr.dur || 0.5), max)} : null;
        cambio({sinProps:true}); M.hoja.repintar(); if(b.transicion){ irA(Math.max(0, b.inicio - 0.6)); reproducir(1); setTimeout(() => { if(U.reproduciendo) pausar(); }, 1600); } });
      enlazar("m-tr-dur", seg1, v => { if(b.transicion) b.transicion.dur = v; });
    }});
}
/* ---------- Relación de aspecto ---------- */
function hojaAspecto(){
  abrirHoja({titulo:"Relación", pintar:cu => {
    cu.innerHTML = `<div class="m-aspectos">${Object.keys(ASPECTOS).map(k => { const a = ASPECTOS[k], s = 34 / Math.max(a.w, a.h);
      return `<button class="m-aspecto${P.aspecto === k ? " on" : ""}" data-a="${k}"><i style="width:${Math.round(a.w * s)}px;height:${Math.round(a.h * s)}px"></i>${k}</button>`; }).join("")}</div>
      <p class="m-sub">${esc((ASPECTOS[P.aspecto] || {}).sub || "")}</p>`;
    cu.querySelectorAll("[data-a]").forEach(b => b.onclick = () => { aplicarAspecto(b.dataset.a); pintarAspectos(); ajustarVisor(); cambio({sinProps:true}); M.hoja.repintar(); });
  }});
}
/* ---------- Fondo: color o desenfocado ---------- */
function hojaFondo(){
  M.pestana.fondo = M.pestana.fondo || ((P.fondo || {}).tipo === "desenfoque" ? "desenfoque" : "color");
  abrirHoja({titulo:"", pintar:cu => {
    const f = P.fondo || {tipo:"negro"}, p = M.pestana.fondo;
    let html = pestanas([["color", "Color"], ["desenfoque", "Desenfocar"]], p);
    if(p === "color"){
      const marca = Object.values((VCFG.marca || {}).colores || {}).filter(hexOk);
      const lista = [...new Set(["#000000", "#ffffff", "#808080", ...marca, "#1e3a8a", "#065f46", "#7c2d12", "#fde68a"].map(x => x.toLowerCase()))];
      html += `<div class="m-colores"><label class="m-color rueda" title="Otro color"><input type="color" id="m-fondo-otro" value="${hexOk(f.color) ? f.color : "#000000"}"></label>
        ${lista.map(x => `<button class="m-color${f.tipo === "color" && (f.color || "").toLowerCase() === x || (x === "#000000" && f.tipo === "negro") ? " on" : ""}" data-c="${x}" style="background:${x}"></button>`).join("")}</div>
        <p class="m-sub">Se ve donde el video no llena el cuadro (por ejemplo, un video horizontal en 9:16 con «Encajar»).</p>`;
    }else{
      const niveles = [["", "Ninguno", 0], ["leve", "Leve", 0.2], ["medio", "Medio", 0.5], ["fuerte", "Fuerte", 0.9]];
      html += `<div class="m-rejilla">${niveles.map(([k, t, v]) => `<button class="m-celda${(f.tipo === "desenfoque" ? (Math.abs((f.intensidad ?? 0.5) - v) < 0.06 ? k : "x") : "") === k ? " on" : ""}" data-d="${v}" data-k="${k}">
        <span class="m-muestra">${k ? `<span style="position:absolute;inset:0;background:conic-gradient(var(--est-aviso),var(--est-acento-linea),var(--est-exito),var(--est-aviso));filter:blur(${2 + v * 10}px)"></span>` : ic("cerrar")}</span>${t}</button>`).join("")}</div>
        ${f.tipo === "desenfoque" ? control("m-fondo-int", "Intensidad", 0, 100, 1, Math.round((f.intensidad ?? 0.5) * 100), v => v) : ""}
        <p class="m-sub">Detrás de cada clip de la pista principal, el mismo clip desenfocado a toda la pantalla.</p>`;
    }
    cu.innerHTML = html;
    alPestanas(cu, k => { M.pestana.fondo = k; M.hoja.repintar(); });
    cu.querySelectorAll("[data-c]").forEach(b => b.onclick = () => { fijarFondo(b.dataset.c === "#000000" ? {tipo:"negro"} : {tipo:"color", color:b.dataset.c}); M.hoja.repintar(); });
    const otro = cu.querySelector("#m-fondo-otro"); if(otro) otro.onchange = () => { fijarFondo({tipo:"color", color:otro.value}); M.hoja.repintar(); };
    cu.querySelectorAll("[data-d]").forEach(b => b.onclick = () => { fijarFondo(b.dataset.k ? {tipo:"desenfoque", intensidad:+b.dataset.d} : {tipo:"negro"}); M.hoja.repintar(); });
    enlazar("m-fondo-int", v => v, v => { P.fondo.intensidad = v / 100; }, v => fijarFondo({intensidad:v / 100}));
  }});
}
/* ---------- Banco: agregar a la pista principal, superponer, sustituir, música y extraer audio ---------- */
function hojaBanco(modo){
  const TIT = {principal:"Agregar", superposicion:"Superposición", sustituir:"Sustituir", audio:"Sonidos", extraer:"Extraer audio de un video"};
  const tipos = modo === "audio" ? ["audios"] : modo === "extraer" ? ["videos"] : ["videos", "imagenes"];
  M.pestana.banco = tipos.includes(M.pestana.banco) ? M.pestana.banco : tipos[0];
  const q = {v:""};
  abrirHoja({titulo:TIT[modo], banco:true, izq:{texto:"Subir", ic:"subir", fn:() => $("#archivo").click()},
    pintar:cu => {
      const tab = M.pestana.banco, todo = (BANCO[tab] || []);
      const lista = todo.filter(m => !q.v || (BancoEB.coincide ? BancoEB.coincide(m, q.v) : (m.name || "").toLowerCase().includes(q.v.toLowerCase()))).slice(0, 240);
      const nombre = m => m.mediateca ? (m.mediateca.titulo || m.name.split(" / ").pop()) : m.name;
      let html = `<input type="search" class="m-buscar" id="m-b-q" placeholder="Buscar" value="${esc(q.v)}">`;
      if(tipos.length > 1) html += pestanas([["videos", "Videos"], ["imagenes", "Fotos"]], tab);
      if(tab === "audios"){
        html += `<div class="m-lista">${lista.map((m, i) => `<div class="m-item"><button class="mini" data-oir="${i}" title="Escuchar" style="border:0;cursor:pointer">${ic("reproducir")}</button>
          <div><b>${esc(nombre(m))}</b><small>${esc(m.carpeta || "")}</small></div><button class="m-mas-chico" data-i="${i}" title="Usar">${ic("mas")}</button></div>`).join("")
          || `<p class="m-sub">No hay audios en el banco. Súbelos con «Subir».</p>`}</div>`;
      }else{
        html += `<div class="m-galeria">${lista.map((m, i) => { const t = tab === "imagenes" ? "imagen" : "video";
          const img = t === "imagen" || m.mediateca || m.miniatura ? `<img loading="lazy" alt="" src="${esc(m.miniatura || (BancoEB.miniatura || miniatura)(m.url))}">`
            : `<img loading="lazy" alt="" src="${esc(api("/api/fotograma?origen=" + encodeURIComponent(m.url) + "&t=0.5&alto=160"))}" onerror="this.remove()"><span class="ico-tipo">${ic("video")}</span>`;
          return `<button data-i="${i}" title="${esc(nombre(m))}">${img}${m.dur ? `<b>${mmss(m.dur)}</b>` : ""}</button>`; }).join("")}</div>
          ${lista.length ? "" : `<p class="m-sub">Nada por aquí. Súbelo con «Subir» o agrégalo a la Mediateca.</p>`}`;
      }
      cu.innerHTML = html;
      const qi = cu.querySelector("#m-b-q"); qi.oninput = () => { q.v = qi.value; const pos = qi.selectionStart; M.hoja.repintar(); const n = M.hoja && $("#m-b-q"); if(n){ n.focus(); n.setSelectionRange(pos, pos); } };
      alPestanas(cu, k => { M.pestana.banco = k; M.hoja.repintar(); });
      let oyendo = null;
      cu.querySelectorAll("[data-oir]").forEach(b => b.onclick = () => { if(oyendo){ oyendo.pause(); }
        const m = lista[+b.dataset.oir]; if(oyendo && oyendo._u === m.url){ oyendo = null; return; }
        oyendo = new Audio(m.url); oyendo._u = m.url; oyendo.play().catch(() => {}); M.hoja.alCerrar = () => oyendo && oyendo.pause(); });
      cu.querySelectorAll("[data-i]").forEach(b => b.onclick = () => usarDelBanco(modo, lista[+b.dataset.i], tab));
    }});
}
async function usarDelBanco(modo, m, tab){
  const tipo = tab === "imagenes" ? "imagen" : tab === "audios" ? "audio" : "video";
  const nombre = m.mediateca ? (m.mediateca.titulo || m.name) : m.name;
  cerrarHoja(false);
  if(modo === "principal"){
    // Como CapCut: entra en la pista principal en el corte más cercano al cabezal y corre lo que sigue.
    const pid = base(), cs = P.clips.filter(c => c.pista === pid).sort((a, b) => a.inicio - b.inicio);
    let t = cs.length ? finClip(cs[cs.length - 1]) : 0;
    const bajo = enCabezal(pid);
    if(bajo) t = U.t - bajo.inicio < bajo.duracion / 2 ? bajo.inicio : finClip(bajo);
    const modo0 = U.modo; U.modo = "insertar";
    try{ await agregarMedio(m.url, tipo, nombre, {pista:pid, t}); } finally{ U.modo = modo0; }
    irA(t);
  }else if(modo === "superposicion"){
    let pid = P.pistas.find(p => p.tipo === "video" && p.id !== base());
    pid = pid ? pid.id : nuevaPista("video");
    const c = await agregarMedio(m.url, tipo, nombre, {pista:pid, t:U.t});
    c.encaje = "contener"; c.kb = {ini:{escala:0.6, x:0, y:0}, fin:{escala:0.6, x:0, y:0}}; cambio();
    toast("Superpuesto: muévelo y pellízcalo en el visor");
  }else if(modo === "sustituir"){
    const c = elegido(); if(!c) return;
    const med = await sondear(m.url, tipo, nombre);
    if((c.tipo === "audio") !== (med.tipo === "audio")){ toast(c.tipo === "audio" ? "Elige un audio" : "Elige un video o una foto"); return; }
    liberar(c.id); c.origen = m.url; c.nombre = med.nombre; c.tipo = med.tipo; c.entrada = 0;
    if((med.tipo === "video" || med.tipo === "audio") && med.dur) c.duracion = Math.min(c.duracion, med.dur / c.velocidad);
    toast("Sustituido: conserva su tiempo y sus ajustes"); cambio();
  }else if(modo === "audio"){
    const pid = primeraPista("audio"); await agregarMedio(m.url, "audio", nombre, {pista:pid, t:U.t});
  }else if(modo === "extraer"){
    const med = await sondear(m.url, "video", nombre);
    const pid = primeraPista("audio"), t = libreDesde(pid, U.t, med.dur || 5);
    const c = clipBase("audio", {pista:pid, origen:m.url, nombre:med.nombre + " (audio)", inicio:t, duracion:med.dur || 5});
    P.clips.push(c); onda(m.url); U.sel = new Set([c.id]); toast("Audio extraído de «" + med.nombre + "»"); cambio();
  }
}
/* ---------- Grabar voz: se graba, se pasa a WAV y se sube al banco; entra en el cabezal ---------- */
function hojaGrabar(){
  const est = {rec:null, partes:[], t0:0, h:0, flujo:null};
  abrirHoja({titulo:"Grabar", html:`<div class="m-grabar"><span></span><button class="m-boton-rec" id="m-rec" title="Grabar">${ic("m-mic")}</button><span></span></div>
      <p class="m-sub" id="m-rec-e" style="text-align:center">Toca para grabar desde el cabezal (${mmss(U.t)}); toca otra vez para terminar.</p>`,
    alCerrar:() => { try{ est.rec && est.rec.state !== "inactive" && est.rec.stop(); }catch(_){ } if(est.flujo) est.flujo.getTracks().forEach(t => t.stop()); clearInterval(est.h); },
    alAbrir:h => {
      const b = h.querySelector("#m-rec"), e = h.querySelector("#m-rec-e"), t0 = U.t;
      b.onclick = async () => {
        if(est.rec && est.rec.state === "recording"){ est.rec.stop(); return; }
        try{ est.flujo = await navigator.mediaDevices.getUserMedia({audio:true}); }
        catch(_){ e.textContent = "Sin permiso para el micrófono: actívalo en el navegador."; return; }
        est.partes = []; est.rec = new MediaRecorder(est.flujo);
        est.rec.ondataavailable = ev => ev.data.size && est.partes.push(ev.data);
        est.rec.onstop = async () => {
          clearInterval(est.h); b.classList.remove("on"); est.flujo.getTracks().forEach(t => t.stop());
          e.textContent = "Guardando la voz…";
          try{
            const wav = await aWav(new Blob(est.partes, {type:est.rec.mimeType}));
            const ahora = new Date(), nom = "voz-" + ahora.toISOString().slice(0, 19).replace(/[-:T]/g, "") + ".wav";
            const r = await fetch(api("/api/subir"), {method:"POST", headers:{"X-Nombre":encodeURIComponent(nom), "Content-Type":"audio/wav"}, body:wav});
            const d = await r.json(); if(!d.ok) throw new Error(d.error || "no se pudo subir");
            cerrarHoja(false); await cargarBanco();
            const pid = primeraPista("audio"); await agregarMedio(d.url, "audio", nom, {pista:pid, t:t0});
          }catch(err){ e.textContent = "No se pudo guardar: " + err.message; }
        };
        est.rec.start(); b.classList.add("on"); const ini = performance.now();
        est.h = setInterval(() => { e.textContent = "Grabando… " + mmss((performance.now() - ini) / 1000); }, 250);
        pausar(); irA(t0); if(duracionTotal() > t0) reproducir(1);   // se oye y se ve el video mientras se graba
      };
    }});
}
async function aWav(blob){
  const ctx = audioCtx() || new AudioContext(), buf = await ctx.decodeAudioData(await blob.arrayBuffer());
  const n = buf.length, sr = buf.sampleRate, datos = buf.getChannelData(0), out = new DataView(new ArrayBuffer(44 + n * 2));
  const txt = (o, s) => { for(let i = 0; i < s.length; i++) out.setUint8(o + i, s.charCodeAt(i)); };
  txt(0, "RIFF"); out.setUint32(4, 36 + n * 2, true); txt(8, "WAVE"); txt(12, "fmt "); out.setUint32(16, 16, true); out.setUint16(20, 1, true);
  out.setUint16(22, 1, true); out.setUint32(24, sr, true); out.setUint32(28, sr * 2, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true);
  txt(36, "data"); out.setUint32(40, n * 2, true);
  for(let i = 0; i < n; i++) out.setInt16(44 + i * 2, clamp(datos[i], -1, 1) * 0x7fff, true);
  return new Blob([out], {type:"audio/wav"});
}
/* ---------- Texto: escribir, plantilla de la marca, fuente, estilo y animación ---------- */
function hojaTexto(c, pestana, nuevo){
  M.pestana.texto = pestana || M.pestana.texto || "plantillas"; M.pestana.estilo = M.pestana.estilo || "color";
  const t = c.texto = c.texto || {};
  abrirHoja({titulo:"", arriba:`<div class="m-hoja-cuerpo" style="flex:none;padding-bottom:0"><div class="m-campo-texto"><textarea id="m-txt" rows="1" placeholder="Escribe el texto">${esc(t.contenido || (t.palabras || []).map(p => p.p).join(" "))}</textarea></div>
      ${t.estilo === "rotulo" ? `<div class="m-campo-texto"><textarea id="m-cargo" rows="1" placeholder="Cargo">${esc(t.cargo || "")}</textarea></div>` : ""}</div>`,
    alCerrar:() => { if(!(t.contenido || "").trim() && !(t.palabras || []).length){ P.clips = P.clips.filter(x => x.id !== c.id); U.sel = new Set(); cambio(); } },
    alAbrir:h => {
      const ta = h.querySelector("#m-txt");
      ta.oninput = () => { editarTexto(c, ta.value); pedirCuadro(); pintarLineaM(); };
      ta.onchange = () => cambio({sinProps:true});
      const cg = h.querySelector("#m-cargo"); if(cg){ cg.oninput = () => { t.cargo = cg.value; pedirCuadro(); }; cg.onchange = () => cambio({sinProps:true}); }
      if(nuevo) setTimeout(() => ta.focus(), 260);
      irA(Math.min(Math.max(U.t, c.inicio), finClip(c) - 1 / P.fps));
    },
    pintar:cu => {
      const p = M.pestana.texto;
      let html = pestanas([["plantillas", "Plantillas"], ["fuente", "Fuente"], ["estilo", "Estilo"], ["animacion", "Animación"]], p);
      if(p === "plantillas"){
        html += `<div class="m-rejilla">${[["titular", "Titular"], ["rotulo", "Nombre y cargo"], ["subtitulo", "Subtítulo"], ["libre", "Libre"]].map(([k, n]) =>
          `<button class="m-celda${(t.estilo || "libre") === k ? " on" : ""}" data-est="${k}"><span class="m-muestra" style="font-weight:700;color:var(--est-texto)">${k === "titular" ? "Aa" : k === "rotulo" ? "Nn" : k === "subtitulo" ? "Ss" : "T"}</span>${n}</button>`).join("")}</div>
          <p class="m-sub">Las plantillas usan la letra y los colores de la marca.</p>`;
      }else if(p === "fuente"){
        const al = t.alinear || (t.estilo === "rotulo" ? "izq" : "centro");
        html += `<div class="m-chips"><button class="m-chip${t.fuente === "titular" || (!t.fuente && t.estilo === "titular") ? " on" : ""}" data-fu="titular" style="font-family:'${esc(fuenteTitular())}'">Titulares</button>
          <button class="m-chip${t.fuente === "texto" || (!t.fuente && t.estilo !== "titular") ? " on" : ""}" data-fu="texto" style="font-family:'${esc(fuenteTexto())}'">Texto</button></div>
          <div class="m-chips"><button class="m-chip${t.negrita !== false ? " on" : ""}" id="m-neg"><b>N</b> Negrita</button><button class="m-chip${t.cursiva ? " on" : ""}" id="m-cur"><i>K</i> Cursiva</button>
          ${["izq", "centro", "der"].map(a => `<button class="m-chip${al === a ? " on" : ""}" data-al="${a}">${{izq:"Izquierda", centro:"Centro", der:"Derecha"}[a]}</button>`).join("")}</div>
          ${control("m-tam", "Tamaño", 16, 300, 1, tamTexto(t, P.ancho, P.alto), v => Math.round(v))}`;
      }else if(p === "estilo"){
        const s = M.pestana.estilo;
        const val = {color:t.color_hex, trazo:(t.trazo || {}).color, sombra:(t.sombra || {}).color, fondo:t.caja ? (t.caja_color || "#000000") : null}[s];
        const marca = Object.values((VCFG.marca || {}).colores || {}).filter(hexOk);
        const lista = [...new Set(["#ffffff", "#000000", ...marca, "#ffd400", "#ff3b30", "#34c759", "#0a84ff"].map(x => x.toLowerCase()))];
        html += pestanas([["color", "Texto"], ["trazo", "Trazo"], ["sombra", "Sombra"], ["fondo", "Fondo"], ["espaciado", "Espaciado"]], s);
        if(s === "espaciado") html += control("m-esp", "Espaciado", -10, 40, 1, +t.espaciado || 0, v => Math.round(v));
        else html += `<div class="m-colores"><button class="m-color ninguno${!val ? " on" : ""}" data-col="" title="Ninguno"></button>
            <label class="m-color rueda" title="Otro color"><input type="color" id="m-col-otro" value="${hexOk(val) ? val : "#ffffff"}"></label>
            ${lista.map(x => `<button class="m-color${(val || "").toLowerCase() === x ? " on" : ""}" data-col="${x}" style="background:${x}"></button>`).join("")}</div>
          ${s === "trazo" && t.trazo ? control("m-tz", "Grosor", 0, 30, 1, +t.trazo.ancho || 0, v => Math.round(v)) : ""}
          ${s === "sombra" && t.sombra ? control("m-sd", "Distancia", 0, 30, 1, +t.sombra.dist || 0, v => Math.round(v)) : ""}
          ${s === "fondo" && t.caja ? control("m-cj", "Opacidad", 0, 100, 1, Math.round((t.caja_opacidad ?? 0.84) * 100), v => v + " %") : ""}`;
      }else{
        const an = c.anim || {};
        html += ["entrada", "salida"].map(l => `<p class="m-sub"><b>${l === "entrada" ? "Entrada" : "Salida"}</b></p><div class="m-chips">${[["", "Ninguna"], ...ANIMACIONES].map(([k, n]) =>
          `<button class="m-chip${((an[l] || {}).tipo || "") === k ? " on" : ""}" data-an="${l}:${k}">${n}</button>`).join("")}</div>`).join("");
      }
      cu.innerHTML = html;
      alPestanas(cu, k => { if(["color", "trazo", "sombra", "fondo", "espaciado"].includes(k)) M.pestana.estilo = k; else M.pestana.texto = k; M.hoja.repintar(); });
      const cam = () => { cambio({sinProps:true}); M.hoja.repintar(); pintarLineaM(); };
      cu.querySelectorAll("[data-est]").forEach(b => b.onclick = () => { const e0 = t.estilo; t.estilo = b.dataset.est;
        if(t.estilo === "rotulo" && e0 !== "rotulo"){ t.alinear = "izq"; t.x = 0.08; t.y = 0.82; } else if(e0 === "rotulo" && t.estilo !== "rotulo"){ t.alinear = null; t.x = 0.5; }
        if(t.estilo === "subtitulo") t.y = 0.78;
        cam(); hojaTexto(c, "plantillas"); });
      cu.querySelectorAll("[data-fu]").forEach(b => b.onclick = () => { t.fuente = b.dataset.fu; cam(); });
      const neg = cu.querySelector("#m-neg"); if(neg) neg.onclick = () => { t.negrita = t.negrita === false ? undefined : false; if(t.negrita === undefined) delete t.negrita; cam(); };
      const cur = cu.querySelector("#m-cur"); if(cur) cur.onclick = () => { t.cursiva = !t.cursiva; cam(); };
      cu.querySelectorAll("[data-al]").forEach(b => b.onclick = () => { t.alinear = b.dataset.al; cam(); });
      enlazar("m-tam", v => Math.round(v), v => { t.tam = v; });
      enlazar("m-esp", v => Math.round(v), v => { t.espaciado = v; });
      const fijaCol = v => { const s = M.pestana.estilo;
        if(s === "color"){ if(v) t.color_hex = v; else delete t.color_hex; }
        else if(s === "trazo"){ t.trazo = v ? {color:v, ancho:(t.trazo || {}).ancho || 6} : null; if(!v) delete t.trazo; }
        else if(s === "sombra"){ t.sombra = v ? {color:v, dist:(t.sombra || {}).dist || 6} : null; if(!v) delete t.sombra; }
        else if(s === "fondo"){ t.caja = !!v; if(v) t.caja_color = v; else delete t.caja_color; }
        cam(); };
      cu.querySelectorAll("[data-col]").forEach(b => b.onclick = () => fijaCol(b.dataset.col));
      const otro = cu.querySelector("#m-col-otro"); if(otro) otro.onchange = () => fijaCol(otro.value);
      enlazar("m-tz", v => Math.round(v), v => { if(t.trazo) t.trazo.ancho = v; });
      enlazar("m-sd", v => Math.round(v), v => { if(t.sombra) t.sombra.dist = v; });
      enlazar("m-cj", v => v + " %", v => { t.caja_opacidad = v / 100; });
      cu.querySelectorAll("[data-an]").forEach(b => b.onclick = () => { const [l, k] = b.dataset.an.split(":"); aplicarPropiedad(c, `anim.${l}.tipo`, k || null); cam();
        if(k) previsualizar(c, l); });
    }});
}
function hojaPlantillasTexto(){
  abrirHoja({titulo:"Plantillas de texto", pintar:cu => {
    cu.innerHTML = `<div class="m-lista">${[["titular", "Titular", "Frase principal, letra de titulares"], ["rotulo", "Nombre y cargo", "Franja inferior de quien habla"],
      ["subtitulo", "Subtítulo", "Texto al pie, con contorno"], ["libre", "Texto libre", "Sin estilo de la marca"]].map(([k, t, d]) =>
      `<div class="m-item"><span class="mini">${ic("texto")}</span><div><b>${t}</b><small>${d}</small></div><button class="m-mas-chico" data-k="${k}">${ic("mas")}</button></div>`).join("")}</div>`;
    cu.querySelectorAll("[data-k]").forEach(b => b.onclick = () => nuevoTexto(b.dataset.k));
  }});
}
/* Subtítulos y stickers: se presta el panel de la computadora (mismos controles y mismo código). */
function prestar(sel, titulo, antes){
  const nodo = $(sel), padre = nodo.parentNode, sig = nodo.nextSibling, oculto = nodo.classList.contains("oculto");
  abrirHoja({titulo, alAbrir:h => { const cu = h.querySelector("#m-hoja-c"); if(antes) cu.insertAdjacentHTML("afterbegin", antes); cu.appendChild(nodo); nodo.classList.remove("oculto"); },
    alCerrar:() => { padre.insertBefore(nodo, sig); nodo.classList.toggle("oculto", oculto); }});
}
function hojaSubtitulos(){
  const c = clipParaHerramienta(["video", "audio"]); if(!c) return;
  pintarLinea(); pintarPropiedades();
  prestar("#p-subs", "Subtítulos automáticos");
}
function hojaStickers(){ pintarMarca(); prestar("#p-marca", "Stickers", `<p class="m-sub">Logos, marcos y bandas de la marca: se ponen sobre el video.</p>`); }
/* ---------- Portada: el cuadro del cabezal como imagen ---------- */
function hojaPortada(){
  abrirHoja({titulo:"Portada", html:`<div style="display:grid;place-items:center"><canvas id="m-portada-cv" style="max-width:100%;max-height:34dvh;border-radius:8px"></canvas></div>
      <p class="m-sub" style="text-align:center">El cuadro del cabezal (${mmss(U.t)}). Desliza la línea de tiempo para elegir otro.</p>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button class="m-pildora" id="m-portada-bajar" style="justify-content:center">${ic("descargar")}Descargar</button>
      <button class="m-primario" id="m-portada-banco">Guardar en el banco</button></div>`,
    alAbrir:h => {
      const cv = h.querySelector("#m-portada-cv"); cv.width = P.ancho; cv.height = P.alto;
      componer(cv.getContext("2d"), U.t, 1);
      const nombre = (P.nombre || "video").replace(/[^\wáéíóúñü-]+/gi, "-") + "-portada.png";
      const blob = () => new Promise(r => cv.toBlob(r, "image/png"));
      h.querySelector("#m-portada-bajar").onclick = async () => { const a = document.createElement("a"); a.href = URL.createObjectURL(await blob()); a.download = nombre; a.click(); };
      h.querySelector("#m-portada-banco").onclick = async () => {
        try{ const r = await fetch(api("/api/subir"), {method:"POST", headers:{"X-Nombre":encodeURIComponent(nombre), "Content-Type":"image/png"}, body:await blob()});
          const d = await r.json(); if(!d.ok) throw new Error(d.error); P.portada = +U.t.toFixed(3); cambio({sinProps:true}); toast("Portada guardada en el banco"); cerrarHoja(false); cargarBanco();
        }catch(e){ toast("No se pudo guardar la portada: " + e.message); } };
    }});
}
/* ---------- Exportar: resolución, cuadros por segundo y tamaño estimado ---------- */
function hojaExportar(){
  abrirHoja({titulo:"Exportar", pintar:cu => {
    const dur = duracionTotal(), mbps = (P.res === 720 ? 5 : 10) * (P.fps > 30 ? 1.5 : 1), mb = dur * mbps / 8 + dur * 0.16 / 8;
    cu.innerHTML = `<p class="m-sub"><b>Resolución</b></p><div class="m-chips">${[720, 1080].map(r => `<button class="m-chip${(P.res || 1080) === r ? " on" : ""}" data-r="${r}">${r}p</button>`).join("")}</div>
      <p class="m-sub"><b>Cuadros por segundo</b></p><div class="m-chips">${[24, 25, 30, 50, 60].map(f => `<button class="m-chip${P.fps === f ? " on" : ""}" data-f="${f}">${f}</button>`).join("")}</div>
      <p class="m-sub">${P.ancho} × ${P.alto} · ${mmss(dur)} · tamaño estimado: <b>${mb < 1 ? "menos de 1" : Math.round(mb)} MB</b></p>
      <button class="m-primario m-primario--ancho" id="m-x-ir"${dur > 0.04 ? "" : " disabled"}>Exportar</button>`;
    cu.querySelectorAll("[data-r]").forEach(b => b.onclick = () => { aplicarAspecto(P.aspecto, +b.dataset.r); pintarProyecto(); ajustarVisor(); cambio({sinProps:true}); M.hoja.repintar(); pintarCab(); });
    cu.querySelectorAll("[data-f]").forEach(b => b.onclick = () => { P.fps = +b.dataset.f; pintarProyecto(); cambio({sinProps:true}); M.hoja.repintar(); });
    cu.querySelector("#m-x-ir").onclick = () => { cerrarHoja(false); $("#b-exportar").click(); };
  }});
}
/* ---------- Ayuda ---------- */
function hojaAyuda(){
  abrirHoja({titulo:"Ayuda", html:`<div class="m-ayuda">
    ${ic("flecha-arriba")}<span><b>Desliza la línea de tiempo</b> para mover el video bajo el cabezal blanco del centro.</span>
    ${ic("acercar")}<span><b>Pellizca la línea</b> para acercar o alejar el tiempo.</span>
    ${ic("seleccion")}<span><b>Toca un clip</b> para editarlo; arrastra sus bordes blancos para recortarlo.</span>
    ${ic("capas")}<span><b>Mantén presionado un clip</b> y arrástralo para cambiarlo de lugar.</span>
    ${ic("m-transicion")}<span><b>Toca la unión</b> entre dos clips para ponerles una transición.</span>
    ${ic("m-girar")}<span><b>En el visor</b>, arrastra lo elegido para moverlo; con dos dedos, pellizca para escalar y gira para rotar.</span>
    ${ic("m-clave")}<span><b>◇ Cuadro clave</b>: fija el encuadre al inicio o al final del clip para que el video se mueva de uno a otro.</span>
    ${ic("guardar")}<span>Todo se <b>guarda solo</b>; en la computadora, el editor tiene la forma de Kdenlive.</span></div>`});
}

/* ====================================================================================================
   Arranque
   ==================================================================================================== */
construir(); enganchar();
const cambiar = () => activar(MQ.matches);
if(MQ.addEventListener) MQ.addEventListener("change", cambiar); else MQ.addListener(cambiar);
cambiar();
})();

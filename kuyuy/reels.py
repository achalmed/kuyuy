"""kuyuy/reels.py — los reels de la radio en el editor de videos (2026-11-14; propuesta en docs/reels-de-la-radio.md).

Desde una emisión del programa (su lote de cortes, `*cortes*.yml` con `tipo: lote_cortes`, el contrato de
`ruray/estudio/video/shorts/README.md` §El lote): elegir o sugerir tramos, escribirlos en el lote, subtítulos
automáticos, muestra y render con la plantilla de la marca, y el paso a la Mediateca (con la pieza de Prensa de la
sesión). El motor es `shorts.py` de Ruray, el mismo de la terminal: los archivos salen con sus nombres y en la salida del
lote. La cola es la del estudio (`SEMAFORO_VIDEO`, un ffmpeg o un Whisper a la vez).

Configuración: KUYUY_EMISIONES (una subcarpeta por emisión). Nada del programa ni de la entidad en el código.

Rutas, bajo el prefijo del editor y con su cookie (`/api/videos/reels/…`):

  GET  emisiones                 → las emisiones con lote
  GET  emision?e=                → el lote, sus cortes (texto, palabras, videos) y si hay transcripción completa
  GET  sugerencias?e=            → tramos propuestos de la transcripción completa
  GET  fuente?e=                 → la grabación (para oír un tramo)
  GET  video?e=&archivo=         → un reel ya compuesto
  POST corte {e, id?, entra, sale, titulo, rotulo, formato, estado} → escribe el corte en el lote (nuevo sin id)
  POST subtitular {e, id, modelo?}     → trabajo: <base>.palabras.json
  POST render {e, id, red?, muestra?}  → trabajo: el reel
  GET  trabajo?id=
  POST mediateca {e, archivo}    → el reel a la Mediateca, vinculado a la pieza de la sesión
"""
from __future__ import annotations

import asyncio
import json
import logging
import os
import re
import shutil
import subprocess
import threading
import time
from pathlib import Path

import yaml
from fastapi import APIRouter, Request
from fastapi.responses import Response
from pydantic_settings import BaseSettings
from ruray import comun
from ruray import mediateca as em

from kuyuy.api import EDITOR

RAIZ = f"{EDITOR.prefijo}/reels"
FORMATOS = ("audiograma", "reencuadre")
ESTADOS = ("publicable", "verificar", "decidir")
CLAVES = ("entra", "sale", "formato", "estado", "titulo", "rotulo")
# La red del motor (redes.json) → el canal de la Mediateca (los del editor de video).
CANAL = {"reels": "instagram", "tiktok": "tiktok", "shorts": "youtube", "facebook": "facebook", "estados": "estados"}

log = logging.getLogger("kuyuy.reels")


class ConfigReels(BaseSettings):
    kuyuy_emisiones: str = ""


config = ConfigReels()


class ErrorReel(Exception):
    def __init__(self, texto: str, codigo: int = 400) -> None:
        super().__init__(texto)
        self.codigo = codigo


# --- el motor (shorts.py, cargado por el servidor del estudio) -----------------------------------------------------


def shorts():
    return comun.servidor().montaje.shorts()


class _Ultimo(logging.Handler):
    def __init__(self) -> None:
        super().__init__(logging.ERROR)
        self.texto = ""

    def emit(self, registro: logging.LogRecord) -> None:
        self.texto = registro.getMessage()


def motor(funcion, *args, **kw):
    """Llama al motor; su `nucleo.abortar` (registro + SystemExit) vuelve como ErrorReel con el mensaje."""
    s, h = shorts(), _Ultimo()
    s.log.addHandler(h)
    try:
        return funcion(*args, **kw)
    except SystemExit as e:
        texto = h.texto or (str(e.code) if isinstance(e.code, str) else "") or "el motor de los cortes se detuvo"
        raise ErrorReel(texto) from None
    finally:
        s.log.removeHandler(h)


# --- las emisiones y sus lotes -------------------------------------------------------------------------------------


def carpeta_emisiones() -> Path:
    if not config.kuyuy_emisiones:
        raise ErrorReel("Falta KUYUY_EMISIONES: la carpeta de las emisiones del programa.", 404)
    carpeta = Path(os.path.expanduser(config.kuyuy_emisiones))
    if not carpeta.is_dir():
        raise ErrorReel("No existe la carpeta de las emisiones (KUYUY_EMISIONES).", 404)
    return carpeta


def lote_de(carpeta: Path) -> Path | None:
    """El lote de cortes de una emisión: el primer `*cortes*.yml|yaml|json` con `tipo: lote_cortes`."""
    for ruta in sorted(p for ext in ("yml", "yaml", "json") for p in carpeta.glob(f"*cortes*.{ext}")):
        try:
            texto = ruta.read_text(encoding="utf-8")
            datos = json.loads(texto) if ruta.suffix == ".json" else yaml.safe_load(texto)
        except (OSError, ValueError, yaml.YAMLError):
            continue
        if isinstance(datos, dict) and datos.get("tipo") == "lote_cortes":
            return ruta
    return None


def emision(nombre: str) -> Path:
    """La ruta del lote de la emisión `nombre` (una subcarpeta directa, nunca una ruta libre)."""
    if not nombre or "/" in nombre or "\\" in nombre or nombre.startswith("."):
        raise ErrorReel("Emisión no válida.", 404)
    carpeta = carpeta_emisiones() / nombre
    lote = lote_de(carpeta) if carpeta.is_dir() else None
    if lote is None:
        raise ErrorReel("Esa emisión no tiene lote de cortes.", 404)
    return lote


def leer(lote: Path) -> dict:
    return motor(shorts().leer_lote, str(lote))


def corte_de(lote: dict, cid: str) -> dict:
    for c in lote.get("cortes") or []:
        if str(c.get("id")) == str(cid):
            return c
    raise ErrorReel("Ese corte no está en el lote.", 404)


# --- la transcripción completa de la emisión (la deja Raphi en el paso 08) ------------------------------------------

_TRANSCRIPCIONES: dict[str, tuple[float, list]] = {}


def _palabras_de(datos) -> list[dict]:
    """[{p, i, f}] (segundos absolutos) de los dos formatos que hay: el JSON de Whisper ({segments: [{words: [{word,
    start, end}]}]}) y la lista [{start, end, text, words: [{w, s, e}]}]."""
    segmentos = datos.get("segments") if isinstance(datos, dict) else datos
    if not isinstance(segmentos, list):
        return []
    out = []
    for seg in segmentos:
        if not isinstance(seg, dict):
            return []
        for w in seg.get("words") or []:
            t = str(w.get("word", w.get("w", ""))).strip()
            i, f = w.get("start", w.get("s")), w.get("end", w.get("e"))
            if t and isinstance(i, (int, float)) and isinstance(f, (int, float)):
                out.append({"p": t, "i": float(i), "f": float(f)})
    return out


def transcripcion(lote: dict) -> tuple[Path | None, list[dict]]:
    """La transcripción con tiempos por palabra junto a la grabación: la del mismo nombre o, si no, otro JSON de esa
    carpeta que lo sea. (ruta, palabras) o (None, [])."""
    fuente = lote.get("_audio") or lote.get("_video")
    if not fuente:
        return None, []
    fuente = Path(fuente)
    if not fuente.parent.is_dir():
        return None, []
    candidatos = [fuente.with_suffix(".json")] + sorted(p for p in fuente.parent.glob("*.json") if p != fuente.with_suffix(".json"))
    for ruta in candidatos:
        if not ruta.is_file() or ruta.name.endswith(".palabras.json"):
            continue
        mt = ruta.stat().st_mtime
        guardada = _TRANSCRIPCIONES.get(str(ruta))
        if guardada and guardada[0] == mt:
            palabras = guardada[1]
        else:
            try:
                palabras = _palabras_de(json.loads(ruta.read_text(encoding="utf-8")))
            except (OSError, ValueError):
                palabras = []
            _TRANSCRIPCIONES[str(ruta)] = (mt, palabras)
        if palabras:
            return ruta, palabras
    return None, []


def tramo(palabras: list[dict], entra: float, sale: float) -> list[dict]:
    return [p for p in palabras if p["i"] >= entra - 0.05 and p["f"] <= sale + 0.3]


def texto_de(palabras: list[dict]) -> str:
    return " ".join(p["p"] for p in palabras)


def _norma(t: str) -> str:
    return re.sub(r"[^\wáéíóúüñ]", "", t.lower())


def aplicar_frases(palabras: list[dict], frases) -> list[dict]:
    """Las `frases` del corte ({mal, bien}): la secuencia de palabras «mal» se cambia por «bien», repartiendo su tiempo."""
    out = [dict(p) for p in palabras]
    for fr in frases or []:
        if not isinstance(fr, dict):
            continue
        mal = [_norma(t) for t in str(fr.get("mal", "")).split() if _norma(t)]
        bien = str(fr.get("bien", "")).split()
        if not mal or not bien:
            continue
        k = 0
        while k + len(mal) <= len(out):
            if [_norma(p["p"]) for p in out[k:k + len(mal)]] == mal:
                i, f = out[k]["i"], out[k + len(mal) - 1]["f"]
                paso = (f - i) / len(bien)
                nuevas = [{"p": t, "i": round(i + n * paso, 3), "f": round(i + (n + 1) * paso, 3)} for n, t in enumerate(bien)]
                out[k:k + len(mal)] = nuevas
                k += len(nuevas)
            else:
                k += 1
    return out


def corregidas(lote: dict, corte: dict, palabras: list[dict]) -> list[dict]:
    """Las palabras con las `frases` del corte y las `correcciones` del lote (las mismas que `cargar_palabras` aplica al
    componer): lo que se lee en el editor es lo que saldrá en los subtítulos."""
    corr = {str(k).lower(): v for k, v in (lote.get("correcciones") or {}).items()}
    out = []
    for p in aplicar_frases(palabras, corte.get("frases")):
        limpio = _norma(p["p"])
        if limpio in corr:
            p = {**p, "p": re.sub(re.escape(limpio), str(corr[limpio] or ""), p["p"], flags=re.I)}
        if _norma(p["p"]):
            out.append(p)
    return out


# --- sugerencias ---------------------------------------------------------------------------------------------------

# Lo que suele hacer que un tramo se entienda solo y valga la pena: cifras, preguntas y vocabulario público.
FUERTES = {"ley", "leyes", "proyecto", "presupuesto", "millones", "soles", "gobierno", "congreso", "derecho", "derechos",
           "problema", "propuesta", "necesitamos", "debemos", "exigimos", "pueblo", "salud", "educación", "trabajo",
           "corrupción", "obra", "obras", "inversión", "docentes", "estudiantes", "jóvenes", "agricultores", "minería",
           "agua", "porque", "nunca", "siempre", "nadie", "todos", "importante", "grave", "urgente"}
ARRANQUES_FLOJOS = {"y", "pero", "entonces", "o", "este", "bueno", "eh", "ah", "ya", "pues", "sí", "no", "que", "como"}


def _frases(palabras: list[dict]) -> list[tuple[int, int]]:
    """Índices [ini, fin] de cada frase: termina en . ? ! o antes de una pausa de más de 1,2 s."""
    out, ini = [], 0
    for k, p in enumerate(palabras):
        ultima = k == len(palabras) - 1
        if ultima or p["p"].rstrip("»”\"')").endswith((".", "?", "!")) or palabras[k + 1]["i"] - p["f"] > 1.2:
            out.append((ini, k))
            ini = k + 1
    return out


def sugerir(palabras: list[dict], ocupados: list[tuple[float, float]], minimo: float = 30, maximo: float = 75,
            cuantas: int = 8) -> list[dict]:
    """Tramos de `minimo` a `maximo` s que empiezan y terminan en frase, puntuados por continuidad, ritmo y contenido,
    sin pisar los `ocupados` (los cortes del lote). Los mejores que no se solapan entre sí."""
    frases = _frases(palabras)
    candidatos = []
    for a, (ia, _) in enumerate(frases):
        inicio = palabras[ia]
        if _norma(inicio["p"]) in ARRANQUES_FLOJOS:
            continue
        for b in range(a, len(frases)):
            fb = frases[b][1]
            dur = palabras[fb]["f"] - inicio["i"]
            if dur > maximo:
                break
            if dur < minimo:
                continue
            ps = palabras[ia:fb + 1]
            huecos = sum(max(0.0, ps[k + 1]["i"] - ps[k]["f"] - 0.6) for k in range(len(ps) - 1))
            ritmo = len(ps) / dur
            cifras = sum(1 for p in ps if re.search(r"\d", p["p"]))
            fuertes = sum(1 for p in ps if _norma(p["p"]) in FUERTES)
            preguntas = sum(1 for p in ps if "?" in p["p"])
            nombres = sum(1 for k in range(1, len(ps)) if ps[k]["p"][:1].isupper()
                          and not ps[k - 1]["p"].endswith((".", "?", "!")))
            puntaje = (min(cifras, 4) * 2 + min(fuertes, 6) + min(preguntas, 2) * 1.5 + min(nombres, 4) * 0.5
                       - huecos * 1.5 - abs(dur - 50) / 15 - (2 if ritmo < 1.8 else 0))
            razones = [r for r in (f"{cifras} cifras" if cifras else "", "con preguntas" if preguntas else "",
                                   "habla continua" if huecos < 2 else "", f"{fuertes} palabras fuertes" if fuertes else "") if r]
            candidatos.append({"entra": inicio["i"], "sale": palabras[fb]["f"], "puntaje": round(puntaje, 2),
                               "texto": texto_de(ps), "razones": razones})
    candidatos.sort(key=lambda c: -c["puntaje"])
    elegidos: list[dict] = []
    tomados = list(ocupados)
    for c in candidatos:
        if any(min(c["sale"], f) - max(c["entra"], i) > 0.3 * (c["sale"] - c["entra"]) for i, f in tomados):
            continue
        elegidos.append(c)
        tomados.append((c["entra"], c["sale"]))
        if len(elegidos) >= cuantas:
            break
    s = shorts()
    elegidos.sort(key=lambda c: c["entra"])
    for c in elegidos:
        primera = re.split(r"(?<=[.?!])\s", c["texto"], maxsplit=1)[0]
        c.update({"dur": round(c["sale"] - c["entra"], 1), "entra": s.s_a_tc(c["entra"]), "sale": s.s_a_tc(c["sale"]),
                  "titulo": primera[:90]})
    return elegidos


# --- escribir el lote sin perder sus comentarios -------------------------------------------------------------------

_CANDADO_LOTES = threading.Lock()
_VALOR = r"(\"(?:[^\"\\]|\\.)*\"|'(?:[^']|'')*'|[^#\n]*?)"


def _yaml(v) -> str:
    return json.dumps(v, ensure_ascii=False)


def _flujo(d: dict) -> str:
    return "{" + ", ".join(f"{k}: {_yaml(v)}" for k, v in d.items()) + "}"


def _editar_texto(texto: str, cid: str | None, campos: dict, nuevo_id: str) -> str:
    """El texto del lote con el corte `cid` cambiado (solo las líneas de sus claves) o, sin `cid`, con un corte nuevo
    al final de `cortes:`. No toca nada más: los comentarios quedan."""
    lineas = texto.splitlines(keepends=True)
    if not texto.endswith("\n"):
        lineas[-1] += "\n"
    if cid is None:
        ini = next((k for k, l in enumerate(lineas) if re.match(r"^cortes:\s*(#.*)?$", l)), None)
        if ini is None:
            raise ErrorReel("El lote no tiene la lista «cortes:» en bloque.")
        fin, sangria = ini + 1, None
        for k in range(ini + 1, len(lineas)):
            l = lineas[k]
            if not l.strip() or l.lstrip().startswith("#"):
                continue
            if not l.startswith((" ", "-")):          # la clave siguiente del lote: ahí termina la lista
                break
            fin = k + 1
            m = re.match(r"^(\s*)- ", l)
            if m and sangria is None:
                sangria = m.group(1)
        sangria = "  " if sangria is None else sangria
        bloque = [f"{sangria}- id: {_yaml(nuevo_id)}  # añadido en el editor de videos (reels)\n"]
        bloque += [f"{sangria}  {k}: {_yaml(campos[k])}\n" for k in CLAVES if k in campos]
        return "".join(lineas[:fin] + bloque + lineas[fin:])
    ident = re.escape(str(cid))
    for k, l in enumerate(lineas):
        flujo = re.match(r"^(\s*-\s*)(\{.*\})(\s*(#.*)?)$", l.rstrip("\n"))
        if flujo and re.search(r"[{,]\s*id:\s*[\"']?" + ident + r"[\"']?\s*[,}]", flujo.group(2)):
            d = yaml.safe_load(flujo.group(2))
            d.update(campos)
            lineas[k] = flujo.group(1) + _flujo(d) + flujo.group(3) + "\n"
            return "".join(lineas)
        bloque = re.match(r"^(\s*)-\s+id:\s*[\"']?" + ident + r"[\"']?\s*(#.*)?$", l.rstrip("\n"))
        if not bloque:
            continue
        sangria = " " * (len(bloque.group(1)) + 2)
        fin = k + 1
        while fin < len(lineas):
            s = lineas[fin]
            if s.strip() and not s.lstrip().startswith("#") and len(s) - len(s.lstrip()) <= len(bloque.group(1)):
                break
            fin += 1
        faltan = dict(campos)
        for j in range(k + 1, fin):
            for clave in list(faltan):
                m = re.match(r"^" + sangria + re.escape(clave) + r":\s*" + _VALOR + r"(\s+#.*)?$", lineas[j].rstrip("\n"))
                if m:
                    lineas[j] = f"{sangria}{clave}: {_yaml(faltan.pop(clave))}{m.group(2) or ''}\n"
        lineas[k + 1:k + 1] = [f"{sangria}{c}: {_yaml(v)}\n" for c, v in faltan.items()]
        return "".join(lineas)
    raise ErrorReel("Ese corte no está en el lote.", 404)


def _nuevo_id(cortes: list[dict]) -> str:
    mayor, prefijo = 0, "C"
    for c in cortes:
        m = re.match(r"^(.*?)(\d+)$", str(c.get("id", "")))
        if m and int(m.group(2)) >= mayor:
            mayor, prefijo = int(m.group(2)), m.group(1)
    return f"{prefijo}{mayor + 1}"


def validar_campos(datos: dict) -> dict:
    s = shorts()
    campos = {}
    for clave in CLAVES:
        if clave not in datos or datos[clave] is None:
            continue
        v = str(datos[clave]).strip()
        if "\n" in v or len(v) > 200:
            raise ErrorReel(f"«{clave}» es demasiado largo o tiene saltos de línea.")
        campos[clave] = v
    for clave in ("entra", "sale"):
        if clave in campos:
            try:
                segundos = s.tc_a_s(campos[clave])
            except ValueError:
                raise ErrorReel(f"«{clave}» no es un tiempo (m:ss o h:mm:ss).") from None
            campos[clave] = s.s_a_tc(segundos).replace(".00", "") if segundos % 1 == 0 else s.s_a_tc(segundos)
    if "formato" in campos and campos["formato"] not in FORMATOS:
        raise ErrorReel("El formato es audiograma o reencuadre.")
    if "estado" in campos and campos["estado"] not in ESTADOS:
        raise ErrorReel("El estado es publicable, verificar o decidir.")
    return campos


def guardar_corte(ruta: Path, cid: str | None, datos: dict) -> str:
    """Escribe el corte en el lote (nuevo si `cid` es None) y comprueba, releyéndolo, que quedó exactamente eso y nada
    más cambió; si no, lo deja como estaba. → el id del corte."""
    s = shorts()
    campos = validar_campos(datos)
    with _CANDADO_LOTES:
        texto = ruta.read_text(encoding="utf-8")
        antes = yaml.safe_load(texto)
        cortes = antes.get("cortes") or []
        if cid is None:
            for clave in ("entra", "sale"):
                if clave not in campos:
                    raise ErrorReel("Un corte nuevo necesita entrada y salida.")
            campos.setdefault("formato", "audiograma")
            campos.setdefault("estado", "verificar")
        else:
            corte_de({"cortes": cortes}, cid)
        ident = cid if cid is not None else _nuevo_id(cortes)
        previo = next((c for c in cortes if str(c.get("id")) == str(ident)), {})
        entra = s.tc_a_s(campos.get("entra", previo.get("entra", 0)))
        sale = s.tc_a_s(campos.get("sale", previo.get("sale", 0)))
        if sale <= entra:
            raise ErrorReel("La salida tiene que ir después de la entrada.")
        nuevo = _editar_texto(texto, cid, campos, ident)
        despues = yaml.safe_load(nuevo)
        otros_antes = [c for c in cortes if str(c.get("id")) != str(ident)]
        otros_despues = [c for c in despues.get("cortes") or [] if str(c.get("id")) != str(ident)]
        hecho = next((c for c in despues.get("cortes") or [] if str(c.get("id")) == str(ident)), None)
        resto = {k: v for k, v in antes.items() if k != "cortes"} == {k: v for k, v in despues.items() if k != "cortes"}
        if (hecho is None or otros_antes != otros_despues or not resto
                or any(str(hecho.get(k)) != v for k, v in campos.items())):
            raise ErrorReel("No se pudo escribir el corte sin tocar el resto del lote: hágalo a mano.", 409)
        tmp = ruta.with_name(f".{ruta.name}.{os.getpid()}.tmp")
        tmp.write_text(nuevo, encoding="utf-8")
        shutil.copymode(ruta, tmp)
        tmp.replace(ruta)
    return str(ident)


# --- lo que el editor muestra --------------------------------------------------------------------------------------


def videos_de(lote: dict, corte: dict) -> list[dict]:
    """Los reels ya compuestos de un corte (en la salida del lote, con el nombre del motor)."""
    salida = Path(lote["_salida"])
    base = shorts().nombre_base(lote, corte)
    if not salida.is_dir():
        return []
    out = []
    for p in sorted(salida.glob(base + "-*.mp4"), key=lambda p: -p.stat().st_mtime):
        resto = p.stem[len(base) + 1:]
        partes = resto.split("-")
        out.append({"archivo": p.name, "red": partes[0], "muestra": "muestra" in partes, "limpio": "limpio" in partes,
                    "por_verificar": resto.endswith("por-verificar"), "bytes": p.stat().st_size,
                    "fecha": time.strftime("%Y-%m-%d %H:%M", time.localtime(p.stat().st_mtime))})
    return out


def resumen_emision(nombre: str, ruta: Path) -> dict:
    lote = leer(ruta)
    cortes = lote.get("cortes") or []
    hechos = sum(1 for c in cortes if any(not v["muestra"] for v in videos_de(lote, c)))
    return {"id": nombre, "episodio": str(lote.get("episodio") or nombre), "lote": ruta.name, "cortes": len(cortes),
            "publicables": sum(1 for c in cortes if c.get("estado") == "publicable"), "hechos": hechos,
            "programa": (lote.get("marca") or {}).get("programa", "")}


def detalle_emision(nombre: str) -> dict:
    ruta = emision(nombre)
    lote = leer(ruta)
    s = shorts()
    trans, palabras = transcripcion(lote)
    fuente = lote.get("_audio") or lote.get("_video")
    salida = Path(lote["_salida"])
    cortes = []
    for c in lote.get("cortes") or []:
        cortes.append({
            "id": str(c.get("id")), "entra": str(c.get("entra")), "sale": str(c.get("sale")), "dur": c["_dur"],
            "entra_s": c["_entra"], "sale_s": c["_sale"], "formato": c.get("formato", "audiograma"),
            "estado": c.get("estado", ""), "titulo": c.get("titulo", ""), "rotulo": c.get("rotulo", ""),
            "texto": texto_de(corregidas(lote, c, tramo(palabras, c["_entra"], c["_sale"]))) if palabras else "",
            "palabras": (salida / (s.nombre_base(lote, c) + ".palabras.json")).is_file(),
            "videos": videos_de(lote, c)})
    redes = s._json(os.path.join(s.AQUI, "redes.json"))["redes"]
    return {"id": nombre, "episodio": str(lote.get("episodio") or nombre), "lote": ruta.name, "marca": lote.get("marca") or {},
            "fuente": bool(fuente and os.path.isfile(fuente)), "video": bool(lote.get("_video")),
            "transcripcion": trans.name if trans else None, "duracion": palabras[-1]["f"] if palabras else None,
            "redes": [{"id": k, "nombre": v.get("nombre", k), "max_s": v.get("max_s")} for k, v in redes.items()],
            "cortes": cortes}


# --- trabajos (la cola del estudio) --------------------------------------------------------------------------------

TRABAJOS: dict[str, dict] = {}
_CANDADO_TRABAJOS = threading.Lock()


def _anotar(tid: str, **campos) -> None:
    with _CANDADO_TRABAJOS:
        TRABAJOS.setdefault(tid, {}).update(campos)


def _nuevo_trabajo(**datos) -> str:
    ahora = time.time()
    with _CANDADO_TRABAJOS:
        for k in [k for k, t in TRABAJOS.items() if ahora - t.get("inicio", ahora) > 6 * 3600]:
            TRABAJOS.pop(k, None)
        tid = os.urandom(6).hex()
        TRABAJOS[tid] = {"estado": "procesando", "etapa": "en cola", "progreso": 0, "inicio": ahora, **datos}
    return tid


def subtitular(tid: str, ruta: Path, cid: str, modelo: str) -> None:
    """Las palabras del corte: de la transcripción completa si la cubre (al instante, con sus `frases`); si no, Whisper."""
    s = shorts()
    try:
        lote = leer(ruta)
        c = corte_de(lote, cid)
        trans, palabras = transcripcion(lote)
        destino = Path(lote["_salida"]) / (s.nombre_base(lote, c) + ".palabras.json")
        if palabras and palabras[-1]["f"] >= c["_sale"] - 1 and palabras[0]["i"] <= c["_entra"] + 1:
            de_donde = f"transcripción completa ({trans.name})"
            propias = [{"p": p["p"], "i": round(p["i"] - c["_entra"], 3), "f": round(p["f"] - c["_entra"], 3)}
                       for p in aplicar_frases(tramo(palabras, c["_entra"], c["_sale"]), c.get("frases"))]
        else:
            fuente = lote.get("_audio") or lote.get("_video")
            if not fuente or not os.path.isfile(fuente):
                raise ErrorReel("No existe la grabación de la emisión.")
            if shutil.which("whisper") is None:
                raise ErrorReel("Whisper no está instalado y la emisión no tiene transcripción completa.")
            _anotar(tid, etapa="en cola")
            with comun.servidor().SEMAFORO_VIDEO:
                _anotar(tid, etapa="transcribiendo con Whisper")
                propias = aplicar_frases(s.transcribir(fuente, c["_entra"], c["_dur"], modelo, prioridad_baja=True),
                                         c.get("frases"))
            de_donde, modelo = f"Whisper {modelo}", modelo
        destino.parent.mkdir(parents=True, exist_ok=True)
        destino.write_text(json.dumps({
            "_": "%s — palabras con sus tiempos del corte %s (GENERADO por el editor de videos, reels; no editar)"
                 % (destino.name, c["id"]),
            "corte": c["id"], "entra": c["entra"], "sale": c["sale"], "entra_s": c["_entra"], "sale_s": c["_sale"],
            "modelo": modelo, "fuente": de_donde, "palabras": propias}, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        _anotar(tid, estado="listo", progreso=100, etapa=de_donde, palabras=len(propias))
    except ErrorReel as e:
        _anotar(tid, estado="error", error=str(e))
    except Exception as e:  # noqa: BLE001 — el error, al editor
        log.exception("subtitular %s", cid)
        _anotar(tid, estado="error", error=f"No se pudo transcribir: {e}")


def componer(tid: str, ruta: Path, cid: str, red: str, muestra: int | None) -> None:
    """El reel con el motor (`preparar_render` + `escribir_ass` + su orden de ffmpeg), un trabajo de la cola a la vez."""
    s = shorts()
    try:
        lote = leer(ruta)
        c = corte_de(lote, cid)
        ajustes = s._json(os.path.join(s.AQUI, "redes.json"))
        if red not in ajustes["redes"]:
            raise ErrorReel("Red desconocida: %s." % red)
        _anotar(tid, etapa="en cola")
        with comun.servidor().SEMAFORO_VIDEO:
            _anotar(tid, etapa="componiendo")
            m = s.Marca()
            p = motor(s.preparar_render, m, lote, c, red, ajustes, muestra)
            os.makedirs(lote["_salida"], exist_ok=True)
            motor(s.escribir_ass, p["ass"], m, lote, c, p["palabras"], c.get("formato", "audiograma"), p["dur"])
            cmd = [p["cmd"][0], "-progress", "pipe:1", "-nostats"] + p["cmd"][1:]
            proc = subprocess.Popen(cmd, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
            for linea in proc.stdout:
                if linea.startswith("out_time_us=") and linea.strip()[12:].isdigit():
                    hecho = int(linea.strip()[12:]) / 1e6
                    _anotar(tid, progreso=min(99, int(100 * hecho / max(p["dur"], 0.1))))
            error = proc.stderr.read()
            if proc.wait() != 0:
                raise ErrorReel("ffmpeg falló: %s" % error.strip()[-400:])
        _anotar(tid, estado="listo", progreso=100, etapa="listo", archivo=os.path.basename(p["salida"]),
                subtitulos=bool(p["palabras"]), por_verificar=p["borrador"])
    except ErrorReel as e:
        _anotar(tid, estado="error", error=str(e))
    except Exception as e:  # noqa: BLE001
        log.exception("render %s", cid)
        _anotar(tid, estado="error", error=f"No se pudo componer: {e}")


def reel(ruta: Path, archivo: str) -> tuple[dict, dict, Path]:
    """(lote, corte, ruta) de un reel ya compuesto, solo si es un .mp4 de un corte del lote en su salida."""
    lote = leer(ruta)
    if not archivo or "/" in archivo or "\\" in archivo or not archivo.endswith(".mp4"):
        raise ErrorReel("Ese video no es de esta emisión.", 404)
    for c in lote.get("cortes") or []:
        if archivo.startswith(shorts().nombre_base(lote, c) + "-"):
            destino = Path(lote["_salida"]) / archivo
            if destino.is_file():
                return lote, c, destino
    raise ErrorReel("Ese video no es de esta emisión.", 404)


# --- las rutas -----------------------------------------------------------------------------------------------------

router = APIRouter(tags=["videos"])


def _sesion(peticion: Request) -> dict | None:
    return comun.leer_sesion(EDITOR, peticion.cookies.get(EDITOR.cookie))


async def _hilo(funcion, *args):
    return await comun._en_hilo(EDITOR.prefijo, funcion, *args)


def _respuesta(funcion):
    """Cookie del editor obligatoria; un ErrorReel vuelve como {ok: false, error} con su código."""
    async def envoltura(peticion: Request) -> Response:
        sesion = _sesion(peticion)
        if sesion is None:
            return comun._error("La sesión del editor venció: vuelva a abrirlo.", 401)
        try:
            return await funcion(peticion, sesion)
        except ErrorReel as e:
            return comun._error(str(e), e.codigo)
    envoltura.__name__ = funcion.__name__
    return envoltura


async def _cuerpo(peticion: Request) -> dict:
    try:
        datos = await peticion.json()
    except ValueError:
        raise ErrorReel("Datos inválidos.") from None
    if not isinstance(datos, dict):
        raise ErrorReel("Datos inválidos: se espera un objeto.")
    return datos


@router.get(f"{RAIZ}/emisiones")
@_respuesta
async def emisiones(peticion: Request, sesion: dict) -> Response:
    def todas():
        carpeta = carpeta_emisiones()
        out = []
        for sub in sorted((p for p in carpeta.iterdir() if p.is_dir() and not p.name.startswith(".")), reverse=True):
            ruta = lote_de(sub)
            if ruta is None:
                continue
            try:
                out.append(resumen_emision(sub.name, ruta))
            except ErrorReel as e:
                out.append({"id": sub.name, "episodio": sub.name, "lote": ruta.name, "error": str(e)})
        return out
    return comun._json({"ok": True, "emisiones": await _hilo(todas), "mediateca": em.con_mediateca(),
                        "pieza": sesion.get("pieza")})


@router.get(f"{RAIZ}/emision")
@_respuesta
async def emision_(peticion: Request, sesion: dict) -> Response:
    return comun._json({"ok": True, **await _hilo(detalle_emision, peticion.query_params.get("e", ""))})


@router.get(f"{RAIZ}/sugerencias")
@_respuesta
async def sugerencias(peticion: Request, sesion: dict) -> Response:
    def calcular():
        lote = leer(emision(peticion.query_params.get("e", "")))
        _, palabras = transcripcion(lote)
        if not palabras:
            return {"ok": True, "sugerencias": [], "aviso": "La emisión no tiene transcripción completa (paso 08, Raphi)."}
        ocupados = [(c["_entra"], c["_sale"]) for c in lote.get("cortes") or []]
        return {"ok": True, "sugerencias": sugerir(palabras, ocupados)}
    return comun._json(await _hilo(calcular))


@router.get(f"{RAIZ}/fuente")
@_respuesta
async def fuente(peticion: Request, sesion: dict) -> Response:
    lote = await _hilo(leer, emision(peticion.query_params.get("e", "")))
    ruta = lote.get("_audio") or lote.get("_video")
    if not ruta or not os.path.isfile(ruta):
        raise ErrorReel("No existe la grabación de la emisión.", 404)
    return comun._archivo(ruta)


@router.get(f"{RAIZ}/video")
@_respuesta
async def video(peticion: Request, sesion: dict) -> Response:
    q = peticion.query_params
    _, _, ruta = await _hilo(reel, emision(q.get("e", "")), q.get("archivo", ""))
    return comun._archivo(ruta)


@router.post(f"{RAIZ}/corte")
@_respuesta
async def corte(peticion: Request, sesion: dict) -> Response:
    datos = await _cuerpo(peticion)
    ruta = emision(str(datos.get("e", "")))
    cid = str(datos["id"]) if datos.get("id") not in (None, "") else None
    ident = await _hilo(guardar_corte, ruta, cid, datos)
    return comun._json({"ok": True, "id": ident})


@router.post(f"{RAIZ}/subtitular")
@_respuesta
async def subtitular_(peticion: Request, sesion: dict) -> Response:
    datos = await _cuerpo(peticion)
    ruta = emision(str(datos.get("e", "")))
    cid = str(datos.get("id", ""))
    modelo = str(datos.get("modelo") or "small")
    if modelo not in ("tiny", "base", "small", "medium"):
        raise ErrorReel("Modelo de Whisper no válido.")
    tid = _nuevo_trabajo(tipo="subtitular", corte=cid)
    threading.Thread(target=subtitular, args=(tid, ruta, cid, modelo), daemon=True).start()
    return comun._json({"ok": True, "trabajo": tid})


@router.post(f"{RAIZ}/render")
@_respuesta
async def render(peticion: Request, sesion: dict) -> Response:
    datos = await _cuerpo(peticion)
    ruta = emision(str(datos.get("e", "")))
    if shutil.which("ffmpeg") is None:
        raise ErrorReel("ffmpeg no está instalado.", 500)
    cid, red = str(datos.get("id", "")), str(datos.get("red") or "reels")
    try:
        muestra = int(datos.get("muestra") or 0) or None
    except (TypeError, ValueError):
        raise ErrorReel("La muestra va en segundos.") from None
    tid = _nuevo_trabajo(tipo="render", corte=cid, red=red)
    threading.Thread(target=componer, args=(tid, ruta, cid, red, muestra), daemon=True).start()
    return comun._json({"ok": True, "trabajo": tid})


@router.get(f"{RAIZ}/trabajo")
@_respuesta
async def trabajo(peticion: Request, sesion: dict) -> Response:
    with _CANDADO_TRABAJOS:
        t = dict(TRABAJOS.get(peticion.query_params.get("id", ""), {"estado": "desconocido"}))
    return comun._json(t)


@router.post(f"{RAIZ}/mediateca")
@_respuesta
async def a_la_mediateca(peticion: Request, sesion: dict) -> Response:
    """El reel a la Mediateca (por su huella, nunca duplica), con la pieza de Prensa de la sesión."""
    if not em.con_mediateca():
        raise ErrorReel("Sin Mediateca: el reel queda en la salida de la emisión.", 404)
    datos = await _cuerpo(peticion)
    lote, c, ruta = await _hilo(reel, emision(str(datos.get("e", ""))), str(datos.get("archivo", "")))
    red = ruta.stem[len(shorts().nombre_base(lote, c)) + 1:].split("-")[0]
    tmp = em.ft.carpeta_temporal() / f"{os.urandom(8).hex()}.mp4"
    await asyncio.to_thread(shutil.copyfile, ruta, tmp)
    pieza = sesion.get("pieza") if isinstance(sesion.get("pieza"), dict) else None
    res = await em.ingresar_ruta(tmp, ruta.name, int(sesion["sub"]), pieza=True,
                                 titulo=str(c.get("titulo") or "") or em.titulo_de_nombre(ruta.name),
                                 canal=CANAL.get(red, ""), pieza_prensa=pieza)
    if res is None:
        raise ErrorReel("No se pudo registrar en la Mediateca.", 500)
    return comun._json({"ok": True, "numero": res["id"], **res})

"""tests/test_reels.py — los reels de la radio en el editor de videos (2026-11-14; docs/reels-de-la-radio.md): una emisión
de prueba con su lote (comentarios incluidos), su grabación y su transcripción; las sugerencias, la escritura del lote
sin perder comentarios, los subtítulos desde la transcripción (con las `frases`), el render con ffmpeg de verdad y el
paso a una Mediateca falsa con la pieza de la sesión.
"""
import json
import shutil
import subprocess
import time
from types import SimpleNamespace

import pytest
import yaml
from fastapi import FastAPI
from fastapi.testclient import TestClient
from ruray import comun as estudio_comun
from ruray import mediateca as estudio_mediateca
from ruray.pruebas import MediatecaFalsa, entorno  # noqa: F401 — el entorno temporal común de los editores (Ruray)
from tiqsi import puertos

from kuyuy import reels
from kuyuy.manifiesto import MANIFIESTO

LOTE = """# lote de prueba: los comentarios se quedan
tipo: lote_cortes
episodio: ep99-2026-11-14
audio: audio/directo.wav
imagen: retrato.png
salida: audio/cortes            # fuera de git
marca:
  programa: "Programa de prueba"
  emisora: "Radio de prueba"
  voz: {nombre: "Voz de prueba", cargo: "Cargo"}
correcciones:
  manai: Manay
cortes:                           # estado: publicable | verificar | decidir
  - id: P-1
    entra: "0:02"           # «Primera frase…»
    sale: "0:12"
    formato: audiograma
    estado: publicable
    titulo: "Un titular"
    frases:
      - {mal: "uno dos", bien: "un dos"}
  - {id: P-2, entra: "0:20", sale: "0:28", formato: audiograma, estado: verificar, titulo: "Otro"}  # en flujo
"""


def _transcripcion(segundos: int = 40) -> list[dict]:
    """Una frase cada 4 s, cuatro palabras de 0,8 s; las de 0:02 a 0:12 dicen «uno dos» y cifras."""
    segs = []
    for k in range(0, segundos, 4):
        palabras = ["Uno", "dos", "300", "millones."] if k < 12 else ["El", "presupuesto", "de", "salud."]
        words = [{"w": " " + w, "s": k + n * 0.9, "e": k + n * 0.9 + 0.8} for n, w in enumerate(palabras)]
        segs.append({"start": k, "end": k + 3.5, "text": " ".join(palabras), "words": words})
    return segs


@pytest.fixture
def emision(entorno, tmp_path, monkeypatch):
    if shutil.which("ffmpeg") is None:
        pytest.skip("sin ffmpeg en esta máquina")
    carpeta = tmp_path / "emisiones" / "2026-11-14-ep99"
    (carpeta / "audio").mkdir(parents=True)
    (carpeta / "08-cortes.yml").write_text(LOTE, encoding="utf-8")
    # un retrato de verdad: con uno de 1×1, ffmpeg no termina el audiograma
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "lavfi", "-i", "color=c=gray:s=400x400", "-frames:v", "1",
                    str(carpeta / "retrato.png")], check=True)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "lavfi", "-i", "sine=frequency=220:duration=40",
                    str(carpeta / "audio" / "directo.wav")], check=True)
    (carpeta / "audio" / "directo.json").write_text(json.dumps(_transcripcion()), encoding="utf-8")
    (tmp_path / "emisiones" / "sin-lote").mkdir()
    monkeypatch.setattr(reels.config, "kuyuy_emisiones", str(tmp_path / "emisiones"))
    monkeypatch.setattr(reels, "TRABAJOS", {})
    return carpeta


@pytest.fixture
def cliente(emision):
    app = FastAPI()
    for r in MANIFIESTO.routers:
        app.include_router(r)
    app.dependency_overrides[puertos.usuario_actual] = lambda: SimpleNamespace(id=7, rol="asesor")
    c = TestClient(app)
    assert c.post("/api/videos/sesion").status_code == 200
    return c


def _esperar(cliente, tid: str) -> dict:
    for _ in range(240):
        t = cliente.get(f"/api/videos/reels/trabajo?id={tid}").json()
        if t["estado"] in ("listo", "error"):
            return t
        time.sleep(0.25)
    raise AssertionError(f"el trabajo no terminó: {t}")


E = "2026-11-14-ep99"


def test_la_pagina_y_la_lista_de_emisiones(cliente):
    assert cliente.get("/api/videos/reels.html").status_code == 200
    r = cliente.get("/api/videos/reels/emisiones").json()
    assert [e["id"] for e in r["emisiones"]] == [E]                    # la carpeta sin lote no aparece
    assert r["emisiones"][0]["cortes"] == 2 and r["emisiones"][0]["publicables"] == 1


def test_sin_sesion_ni_rutas_libres(cliente, emision):
    sin = TestClient(cliente.app)
    assert sin.get("/api/videos/reels/emisiones").status_code == 401
    for e in ("..", "../emisiones", "sin-lote", ".oculta"):
        assert cliente.get(f"/api/videos/reels/emision?e={e}").status_code == 404, e
    assert cliente.get(f"/api/videos/reels/video?e={E}&archivo=..%2F08-cortes.yml").status_code == 404


def test_el_detalle_trae_el_texto_de_la_transcripcion(cliente):
    d = cliente.get(f"/api/videos/reels/emision?e={E}").json()
    assert d["transcripcion"] == "directo.json" and d["fuente"]
    p1 = d["cortes"][0]
    assert p1["id"] == "P-1" and "300 millones." in p1["texto"] and p1["dur"] == 10
    assert any(r["id"] == "reels" for r in d["redes"])


def test_escribir_el_lote_conserva_los_comentarios(cliente, emision):
    lote = emision / "08-cortes.yml"
    r = cliente.post("/api/videos/reels/corte", json={"e": E, "id": "P-1", "titulo": "Nuevo titular", "sale": "0:13.5"})
    assert r.json() == {"ok": True, "id": "P-1"}
    texto = lote.read_text(encoding="utf-8")
    assert '# «Primera frase…»' in texto and "# fuera de git" in texto and "# en flujo" in texto
    assert 'titulo: "Nuevo titular"' in texto and 'sale: "0:13.50"' in texto
    # el corte en flujo también, y uno nuevo al final de la lista
    assert cliente.post("/api/videos/reels/corte", json={"e": E, "id": "P-2", "estado": "publicable"}).json()["ok"]
    r = cliente.post("/api/videos/reels/corte", json={"e": E, "entra": "0:30", "sale": "0:38", "titulo": "Sugerido"})
    assert r.json()["id"] == "P-3"
    datos = yaml.safe_load(lote.read_text(encoding="utf-8"))
    assert [c["id"] for c in datos["cortes"]] == ["P-1", "P-2", "P-3"]
    assert datos["cortes"][1]["estado"] == "publicable" and datos["cortes"][2]["estado"] == "verificar"
    assert datos["cortes"][0]["frases"] == [{"mal": "uno dos", "bien": "un dos"}]   # lo anidado, intacto
    # lo inválido no escribe
    antes = lote.read_text(encoding="utf-8")
    for malo in ({"id": "P-1", "entra": "0:20", "sale": "0:10"}, {"id": "P-1", "formato": "cuadrado"},
                 {"id": "P-9", "titulo": "x"}, {"entra": "0:01"}, {"id": "P-1", "titulo": "a\nb"}):
        assert not cliente.post("/api/videos/reels/corte", json={"e": E, **malo}).json()["ok"], malo
    assert lote.read_text(encoding="utf-8") == antes


def test_sugerencias_sin_pisar_los_cortes(cliente):
    s = cliente.get(f"/api/videos/reels/sugerencias?e={E}").json()["sugerencias"]
    assert s, "sin sugerencias"
    for x in s:
        assert 30 <= x["dur"] <= 75 and x["texto"] and x["titulo"]
    assert reels.sugerir(reels._palabras_de(_transcripcion()), [(0, 40)]) == []          # todo ocupado: nada


def test_subtitulos_desde_la_transcripcion_con_frases(cliente, emision):
    t = _esperar(cliente, cliente.post("/api/videos/reels/subtitular", json={"e": E, "id": "P-1"}).json()["trabajo"])
    assert t["estado"] == "listo" and t["etapa"].startswith("transcripción completa"), t
    datos = json.loads((emision / "audio" / "cortes" / "ep99-2026-11-14-p-1.palabras.json").read_text(encoding="utf-8"))
    textos = [p["p"] for p in datos["palabras"]]
    assert textos[1:3] == ["un", "dos"] and "Uno" not in textos          # la frase corregida
    assert datos["palabras"][0]["i"] >= 0 and datos["fuente"].startswith("transcripción completa")   # desde la entrada
    assert cliente.get(f"/api/videos/reels/emision?e={E}").json()["cortes"][0]["palabras"]


def test_render_y_mediateca_con_la_pieza(cliente, emision, tmp_path, monkeypatch):
    _esperar(cliente, cliente.post("/api/videos/reels/subtitular", json={"e": E, "id": "P-1"}).json()["trabajo"])
    t = _esperar(cliente, cliente.post("/api/videos/reels/render", json={"e": E, "id": "P-1", "muestra": 2}).json()["trabajo"])
    assert t["estado"] == "listo", t
    assert t["archivo"] == "ep99-2026-11-14-p-1-reels-muestra.mp4" and t["subtitulos"]
    v = cliente.get(f"/api/videos/reels/video?e={E}&archivo={t['archivo']}")
    assert v.status_code == 200 and v.content[4:8] == b"ftyp"
    videos = cliente.get(f"/api/videos/reels/emision?e={E}").json()["cortes"][0]["videos"]
    assert videos[0]["muestra"] and videos[0]["red"] == "reels"
    # un corte por verificar lo delata el nombre
    t2 = _esperar(cliente, cliente.post("/api/videos/reels/render", json={"e": E, "id": "P-2", "muestra": 1}).json()["trabajo"])
    assert t2["archivo"].endswith("-por-verificar.mp4") and not t2["subtitulos"]
    # sin Mediateca, lo dice; con ella, entra con la pieza de la sesión y el canal de la red
    assert cliente.post("/api/videos/reels/mediateca", json={"e": E, "archivo": t["archivo"]}).status_code == 404
    falsa = MediatecaFalsa(tmp_path / "mediateca")
    monkeypatch.setattr(estudio_mediateca, "ft", falsa)
    monkeypatch.setattr(estudio_mediateca, "con_mediateca", lambda: True)

    async def pieza_de(pid):
        return {"id": pid, "titular": "Pieza"} if pid else None
    monkeypatch.setattr(estudio_comun, "pieza_de", pieza_de)
    cliente.post("/api/videos/sesion", json={"pieza": 9})
    r = cliente.post("/api/videos/reels/mediateca", json={"e": E, "archivo": t["archivo"]}).json()
    assert r["ok"] and falsa.ingresos[0]["usuario_id"] == 7
    assert falsa.ingresos[0]["metadatos"]["titulo"] == "Un titular"
    assert "pieza:9" in falsa.ingresos[0]["usos"] and "red:instagram" in falsa.ingresos[0]["usos"]
    assert (emision / "audio" / "cortes" / t["archivo"]).is_file()                   # el original se queda en la salida


def test_sin_carpeta_de_emisiones_lo_dice(cliente, monkeypatch):
    monkeypatch.setattr(reels.config, "kuyuy_emisiones", "")
    r = cliente.get("/api/videos/reels/emisiones")
    assert r.status_code == 404 and "KUYUY_EMISIONES" in r.json()["error"]

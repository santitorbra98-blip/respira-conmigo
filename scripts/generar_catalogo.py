"""Genera prototipo/data/productos.js a partir del CSV de WooCommerce.
Uso: python3 scripts/generar_catalogo.py "<archivo.csv>"
"""
import csv, json, re, sys, html
from pathlib import Path

csv_path = Path(sys.argv[1])
out = Path(__file__).resolve().parent.parent / "prototipo" / "data" / "productos.js"
rows = list(csv.DictReader(open(csv_path, encoding="utf-8-sig")))

def limpiar(t):
    t = html.unescape(re.sub(r"<[^>]+>", " ", t or ""))
    t = t.replace("\\n", " ")
    return re.sub(r"\s+", " ", t).strip()

def precio(p):
    p = (p or "").strip().replace(",", ".")
    try: return float(p)
    except ValueError: return None

# Rutas por necesidad (buscador «¿Qué necesitas?»)
def necesidad(nombre, cats):
    n, c = nombre.lower(), cats.lower()
    if any(k in n for k in ("quinton", "pari", "montesol", "rinopas", "muconeb")): return "nariz"
    if "probactis" in n: return "nariz"
    if "apnea" in c or "dreamstation" in n or "dreamwear" in n or "amara" in n or "oxysleep" in n: return "dormir"
    if "oxigeno" in c or "oxígeno" in c or "pulsiox" in n or "gafas nasales" in n: return "oxigeno"
    if "entrenamiento" in c or "powerbreathe" in n.replace(" ", "") or "ex1" in n or "accesorios de fisioterapia" in c: return "entrenar"
    if "secreciones" in c or "shaker" in n or "flow" in n or "tos" in c or "incentivador" in n or "crosspatch" in n: return "secreciones"
    if "inhala" in c or "nebuliz" in c: return "inhalar"
    return "otros"

# Las variaciones se agrupan dentro de su producto padre
variaciones = {}
for r in rows:
    if r["Tipo"] == "variation":
        padre = r["Superior"].replace("id:", "")
        variaciones.setdefault(padre, []).append(r)

EXCLUIR_CATS = ("servicios", "cursos")
EXCLUIR_NOMBRES = ("prueba", "sesión", "fisioterapia respiratoria")

productos = []
for r in rows:
    if r["Tipo"] == "variation" or r["Publicado"] != "1": continue
    nombre = r["Nombre"].strip().rstrip(".")
    cats = r["Categorías"] or ""
    if any(k in cats.lower() for k in EXCLUIR_CATS): continue
    if nombre.lower() in EXCLUIR_NOMBRES or "1ª sesión" in nombre.lower(): continue
    vs = variaciones.get(r["ID"], [])
    precios = [p for p in ([precio(r["Precio normal"])] + [precio(v["Precio normal"]) for v in vs]) if p]
    opciones = limpiar(r["Valor(es) del atributo 1"])
    img = (r["Imágenes"] or "").split(",")[0].strip()
    corta = limpiar(r["Descripción corta"]) or limpiar(r["Descripción"])
    productos.append({
        "id": r["ID"],
        "nombre": nombre,
        "categoria": cats.split(",")[0].split(">")[-1].strip() if cats else "Otros",
        "necesidad": necesidad(nombre, cats),
        "precio": min(precios) if precios else None,
        "desde": len(set(precios)) > 1,
        "opciones": opciones,
        "atributo": r["Nombre del atributo 1"],
        "imagen": img,
        "descripcion": corta[:420],
    })

productos.sort(key=lambda p: (p["necesidad"], p["nombre"]))
out.write_text("window.PRODUCTOS = " + json.dumps(productos, ensure_ascii=False, indent=1) + ";\n", encoding="utf-8")
from collections import Counter
print(len(productos), "productos →", out)
print(Counter(p["necesidad"] for p in productos))

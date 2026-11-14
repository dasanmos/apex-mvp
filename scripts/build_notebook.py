"""Convierte scripts/generar_fichas.py (formato '# %%') en notebooks/01_generar_fichas.ipynb.

Uso:  pip install nbformat && python scripts/build_notebook.py
Así el script y el cuaderno de Colab nunca se desincronizan.
"""
from pathlib import Path

import nbformat as nbf

RAIZ = Path(__file__).resolve().parent.parent
fuente = (RAIZ / "scripts" / "generar_fichas.py").read_text(encoding="utf-8")

celdas, tipo, buffer = [], None, []


def cerrar():
    if tipo is None:
        return
    texto = "\n".join(buffer).strip("\n")
    if not texto:
        return
    if tipo == "md":
        lineas = [l[2:] if l.startswith("# ") else l.lstrip("#") for l in texto.split("\n")]
        celdas.append(nbf.v4.new_markdown_cell("\n".join(lineas)))
    else:
        celdas.append(nbf.v4.new_code_cell(texto))


for linea in fuente.split("\n"):
    if linea.startswith("# %%"):
        cerrar()
        tipo = "md" if "[markdown]" in linea else "code"
        buffer = []
    else:
        buffer.append(linea)
cerrar()

nb = nbf.v4.new_notebook(cells=celdas)
nb.metadata["kernelspec"] = {"display_name": "Python 3", "language": "python", "name": "python3"}
nb.metadata["colab"] = {"name": "01_generar_fichas.ipynb", "provenance": []}
salida = RAIZ / "notebooks" / "01_generar_fichas.ipynb"
nbf.write(nb, salida)
print("Cuaderno generado:", salida)

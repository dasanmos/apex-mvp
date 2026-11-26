# %% [markdown]
# # Ficha 360° · Green Services and Solutions SAS
# **Equipo Apex (E-UUBH) · Hackatón EstudIA · Reto 4: IA en operaciones**
#
# Este cuaderno hace tres cosas:
# 1. Genera datos **sintéticos** de clientes, ventas y TRM (no hay datos reales).
# 2. Los guarda en una base de datos **SQLite** (`data/green.db`) y los une por cliente con SQL.
# 3. Calcula la ficha 360° de cada cliente y las alertas de ciclo de compra vencido, y las
#    exporta a `fichas_ejemplo.json`, que lee la app de React.
#
# > ⚠️ **Confidencialidad:** Colab corre en servidores de Google. Aquí solo se usan datos
# > sintéticos. Si la empresa entrega datos enmascarados reales, procésalos en local
# > (`python scripts/generar_fichas.py`), nunca en Colab ni en un repositorio público.

# %%
import json
import sqlite3
from pathlib import Path

import numpy as np
import pandas as pd

# --- Parámetros (cámbialos aquí) ---
N_CLIENTES = 40
SEMILLA = 42
HOY = pd.Timestamp("2026-11-14")      # fecha de corte del análisis
UMBRAL_FRIO_DIAS = 180                # supuesto: sin compras en 180 días = Frío
MIN_COMPRAS_FRECUENTE = 4             # supuesto: 4 o más compras en 12 meses = Frecuente
FACTOR_CICLO = 1.0                    # alerta si días sin compra > ciclo habitual x factor
PRODUCTOS = ["Licencia", "Soporte", "Equipo", "Almacenamiento"]

# En Colab la raíz es /content; en local es la carpeta del repositorio.
RAIZ = Path(__file__).resolve().parent.parent if "__file__" in globals() else Path.cwd()
DB_PATH = RAIZ / "data" / "green.db"
JSON_PATH = RAIZ / "frontend" / "public" / "fichas_ejemplo.json"

# %% [markdown]
# ## 1. Datos sintéticos
# Incluyen a propósito unos pocos defectos (duplicados e ID vacío) para demostrar el
# chequeo de calidad.

# %%
def generar_datos(n, semilla, hoy):
    rng = np.random.default_rng(semilla)
    clientes = pd.DataFrame({
        "id_cliente": [f"C{i:03d}" for i in range(n)],
        "nombre": [f"Cliente {i:03d}" for i in range(n)],
        # Supuesto: la definición real de "base instalada" está por confirmar.
        "base_instalada": (rng.random(n) < 0.3).astype(int),
    })

    filas = []
    for id_cliente in clientes.id_cliente:
        ciclo = int(rng.integers(20, 120))                      # ciclo propio de cada cliente
        # Última compra: entre hoy y ~2 ciclos atrás (así solo una parte queda con ciclo vencido).
        fecha = hoy - pd.Timedelta(days=int(rng.integers(0, int(ciclo * 2.2))))
        for _ in range(int(rng.integers(1, 9))):
            filas.append((
                id_cliente,
                fecha.strftime("%Y-%m-%d"),
                str(rng.choice(PRODUCTOS)),
                int(round(float(rng.uniform(0.5, 20)) * 1e6)),  # valor en COP
            ))
            fecha -= pd.Timedelta(days=max(1, int(ciclo * rng.uniform(0.8, 1.2))))
    ventas = pd.DataFrame(filas, columns=["id_cliente", "fecha", "producto", "valor_cop"])

    # Defectos sembrados: 2 filas duplicadas y 1 venta con ID de cliente vacío.
    duplicadas = ventas.sample(2, random_state=1)
    sin_id = ventas.sample(1, random_state=2).assign(id_cliente="")
    ventas = pd.concat([ventas, duplicadas, sin_id], ignore_index=True)

    dias = pd.date_range("2021-01-01", hoy)
    trm = pd.DataFrame({
        "fecha": dias.strftime("%Y-%m-%d"),
        "trm": (4000 + np.cumsum(rng.normal(0, 8, len(dias)))).round(2),
    })
    return clientes, ventas, trm

# %% [markdown]
# ## 2. Base de datos SQLite

# %%
def guardar_sqlite(clientes, ventas, trm, ruta):
    ruta.parent.mkdir(parents=True, exist_ok=True)
    con = sqlite3.connect(ruta)
    clientes.to_sql("clientes", con, if_exists="replace", index=False)
    ventas.to_sql("ventas", con, if_exists="replace", index=False)
    trm.to_sql("trm", con, if_exists="replace", index=False)
    con.execute("CREATE INDEX IF NOT EXISTS idx_ventas_cliente ON ventas(id_cliente)")
    con.execute("CREATE INDEX IF NOT EXISTS idx_trm_fecha ON trm(fecha)")
    con.commit()
    return con

# %% [markdown]
# ## 3. Tabla maestra, calidad, segmentos y alertas

# %%
def _num(x):
    return None if pd.isna(x) else float(x)


def construir_fichas(con, hoy):
    # Tabla maestra: cada venta con la TRM de su fecha.
    ventas = pd.read_sql(
        """SELECT v.id_cliente, v.fecha, v.producto, v.valor_cop, t.trm
           FROM ventas v LEFT JOIN trm t ON t.fecha = v.fecha""",
        con, parse_dates=["fecha"],
    )
    clientes = pd.read_sql("SELECT * FROM clientes", con)

    # Chequeo básico de calidad (antes de limpiar).
    id_limpio = ventas.id_cliente.fillna("").str.strip()
    clave = ["id_cliente", "fecha", "producto", "valor_cop"]
    calidad = {
        "ventas_totales": int(len(ventas)),
        "duplicados": int(ventas.duplicated(subset=clave).sum()),
        "ids_vacios": int((id_limpio == "").sum()),
        "ids_sin_cliente": int(((id_limpio != "") & ~id_limpio.isin(clientes.id_cliente)).sum()),
        "sin_trm": int(ventas.trm.isna().sum()),
    }
    ventas = ventas.drop_duplicates(subset=clave)
    ventas = ventas[ventas.id_cliente.isin(clientes.id_cliente)]
    calidad["ventas_limpias"] = int(len(ventas))

    por_cliente = {k: g.sort_values("fecha") for k, g in ventas.groupby("id_cliente")}
    fichas = []
    for c in clientes.itertuples():
        h = por_cliente.get(c.id_cliente)
        if h is None:
            continue
        ultima = h.fecha.max()
        dias_sin = int((hoy - ultima).days)
        # Una «compra» es un día con compras: varias líneas del mismo día cuentan una vez (igual que la app).
        dias = h.fecha.drop_duplicates()
        ciclo = _num(dias.diff().dt.days.median())       # ciclo habitual = mediana entre compras
        n12 = int((dias > hoy - pd.Timedelta(days=365)).sum())
        if dias_sin > UMBRAL_FRIO_DIAS:
            segmento = "Frío"
        elif n12 >= MIN_COMPRAS_FRECUENTE:
            segmento = "Frecuente"
        else:
            segmento = "Ocasional"
        alerta = ciclo is not None and dias_sin > ciclo * FACTOR_CICLO
        fichas.append({
            "id": c.id_cliente,
            "nombre": c.nombre,
            "segmento": segmento,
            "base_instalada": bool(c.base_instalada),
            "ultima_compra": ultima.strftime("%Y-%m-%d"),
            "dias_sin_compra": dias_sin,
            "ciclo_dias": ciclo,
            "dias_retraso": round(dias_sin - ciclo) if alerta else 0,
            "alerta": bool(alerta),
            "n_compras": int(len(dias)),
            "compras_12m": n12,
            "total_cop": int(h.valor_cop.sum()),
            "ticket_promedio_cop": int(h.valor_cop.sum() / len(dias)),
            "compras": [
                {
                    "fecha": r.fecha.strftime("%Y-%m-%d"),
                    "producto": r.producto,
                    "valor_cop": int(r.valor_cop),
                    "trm": _num(r.trm),
                    "valor_usd": round(r.valor_cop / r.trm, 2) if pd.notna(r.trm) else None,
                }
                for r in h.itertuples()
            ],
        })

    resumen = {
        "clientes": len(fichas),
        "alertas": sum(f["alerta"] for f in fichas),
        "por_segmento": {s: sum(f["segmento"] == s for f in fichas) for s in ("Frecuente", "Ocasional", "Frío")},
        "base_instalada": sum(f["base_instalada"] for f in fichas),
    }
    return {
        "generado": hoy.strftime("%Y-%m-%d"),
        "datos": "sintéticos",
        "parametros": {
            "umbral_frio_dias": UMBRAL_FRIO_DIAS,
            "min_compras_frecuente": MIN_COMPRAS_FRECUENTE,
            "factor_ciclo": FACTOR_CICLO,
        },
        "resumen": resumen,
        "calidad": calidad,
        "clientes": fichas,
    }

# %% [markdown]
# ## 4. Ejecutar y exportar

# %%
clientes, ventas, trm = generar_datos(N_CLIENTES, SEMILLA, HOY)
con = guardar_sqlite(clientes, ventas, trm, DB_PATH)
resultado = construir_fichas(con, HOY)

JSON_PATH.parent.mkdir(parents=True, exist_ok=True)
JSON_PATH.write_text(json.dumps(resultado, ensure_ascii=False, indent=1), encoding="utf-8")
print("Base de datos:", DB_PATH)
print("Archivo para React:", JSON_PATH)
print("Resumen:", resultado["resumen"])
print("Calidad:", resultado["calidad"])

# %% [markdown]
# ## 5. Explorar con SQL (opcional)
# Ejemplo: los 5 clientes con más compras y su última fecha.

# %%
pd.read_sql(
    """SELECT id_cliente, COUNT(*) AS compras, MAX(fecha) AS ultima_compra, SUM(valor_cop) AS total_cop
       FROM ventas WHERE id_cliente <> '' GROUP BY id_cliente ORDER BY compras DESC LIMIT 5""",
    con,
)

# %% [markdown]
# ## 6. Descargar el archivo (solo en Colab)

# %%
try:
    from google.colab import files
    files.download(str(JSON_PATH))
except ImportError:
    print("No estás en Colab: el archivo ya quedó en", JSON_PATH)

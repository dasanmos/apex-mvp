"""Genera un Excel de PRUEBA (datos sintéticos, semilla distinta a la del ejemplo) con casos conocidos
y el JSON equivalente para la app. Uso: python scripts/generar_excel_prueba.py [carpeta_salida]"""
import io, json, sqlite3, sys
from pathlib import Path
import numpy as np, pandas as pd
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill

RAIZ = Path(__file__).resolve().parent.parent
HOY = pd.Timestamp("2026-11-14")
FRIO, MIN_FREC = 180, 4
PRODUCTOS = ["Licencia", "Soporte", "Equipo", "Almacenamiento"]
rng = np.random.default_rng(2026)

def habil(f):                       # mueve al día hábil anterior (la TRM solo existe en días hábiles)
    while f.weekday() >= 5:
        f -= pd.Timedelta(days=1)
    return f

# (grupo, cantidad, ciclo_min, ciclo_max, factor_L_min, factor_L_max, n_min, n_max)
GRUPOS = [("Al día frecuente", 8, 20, 45, 0.3, 0.7, 6, 9),
          ("Ciclo vencido", 8, 30, 90, 1.3, 2.0, 3, 7),
          ("Frío", 5, 60, 120, 1.7, 3.0, 2, 5),
          ("Ocasional al día", 5, 90, 150, 0.4, 0.7, 2, 3),
          ("Una sola compra", 4, 0, 0, 0, 0, 1, 1)]
clientes, ventas, caso = [], [], {}
k = 0
for grupo, cant, c0, c1, l0, l1, n0, n1 in GRUPOS:
    for _ in range(cant):
        k += 1
        nit = f"90{rng.integers(1000000, 9999999)}"
        nombre = f"Cliente Prueba {k:02d}"
        clientes.append((nit, nombre, "Sí" if rng.random() < 0.3 else "No"))
        n = int(rng.integers(n0, n1 + 1))
        if grupo == "Una sola compra":
            ciclo, L = 0, int(rng.integers(10, 200))
        else:
            ciclo = int(rng.integers(c0, c1 + 1))
            L = int(ciclo * rng.uniform(l0, l1))
            if grupo == "Frío":
                L = max(L, 185)
        f = HOY - pd.Timedelta(days=L)
        for i in range(n):
            if (HOY - f).days > 690:
                break
            ventas.append([nit, nombre, habil(f), str(rng.choice(PRODUCTOS)), int(round(rng.uniform(0.8, 25) * 1e6, -3))])
            f -= pd.Timedelta(days=ciclo)
        caso[nit] = grupo
# defectos conocidos
dup = [list(ventas[i]) for i in (0, 1)]
ventas += dup
ventas.append(["", "Sin NIT", habil(HOY - pd.Timedelta(days=30)), "Soporte", 500000])
v_fin = ventas[5].copy(); v_fin[2] = pd.Timestamp("2026-10-10"); ventas.append(v_fin)   # sábado: sin TRM
ventas = [v for v in ventas]
rng.shuffle(ventas)

x, trm = 4050.0, []
for d in pd.bdate_range("2024-10-01", HOY):
    x += float(rng.normal(0, 9)); trm.append([d.to_pydatetime(), round(x, 2)])

# --- verdad esperada con las mismas reglas de la app
df = pd.DataFrame([v for v in ventas if v[0]], columns=["nit", "cli", "fecha", "prod", "valor"]).drop_duplicates(subset=["nit", "fecha", "prod", "valor"])
esperado = []
for nit, g in df.groupby("nit"):
    g = g.sort_values("fecha"); ult = g.fecha.max(); dias = (HOY - ult).days
    ciclo = g.fecha.diff().dt.days.median()
    n12 = int((g.fecha > HOY - pd.Timedelta(days=365)).sum())
    seg = "Frío" if dias > FRIO else "Frecuente" if n12 >= MIN_FREC else "Ocasional"
    alerta = bool(pd.notna(ciclo) and dias > ciclo)
    esperado.append([nit, g.cli.iloc[0], caso[nit], dias, None if pd.isna(ciclo) else int(ciclo), seg, "Sí" if alerta else "No"])

wb = Workbook(); ws = wb.active; ws.title = "Ventas"
ws.append(["NIT", "Cliente", "Fecha", "Producto", "Valor"])
for v in ventas: ws.append(v)
for c in ws["C"][1:]: c.number_format = "yyyy-mm-dd"
for c in ws["E"][1:]: c.number_format = '"$" #,##0'
wc = wb.create_sheet("Clientes"); wc.append(["NIT", "Nombre", "Base instalada"]); [wc.append(list(c)) for c in clientes]
wt = wb.create_sheet("TRM"); wt.append(["Fecha", "TRM"]); [wt.append(r) for r in trm]
for r in wt["A"][1:]: r.number_format = "yyyy-mm-dd"
we = wb.create_sheet("Resultado esperado")
we.append(["NIT", "Cliente", "Grupo de prueba", "Días sin compra", "Ciclo (días)", "Segmento esperado", "¿Alerta?"]); [we.append(e) for e in esperado]
wn = wb.create_sheet("Notas")
for t in ["Datos 100% sintéticos (semilla distinta al ejemplo del repositorio). Fecha de corte: 2026-11-14.",
          "Defectos incluidos a propósito: 2 ventas duplicadas, 1 venta sin NIT, 1 venta en sábado (sin TRM).",
          "Reglas: frío = más de 180 días sin comprar; frecuente = 4 o más compras en 12 meses; alerta = días sin comprar > ciclo (mediana entre compras).",
          "Los clientes con una sola compra no tienen ciclo, por lo que no generan alerta.",
          "La hoja «Resultado esperado» sirve para verificar que la app produce lo mismo."]: wn.append([t])
wn.column_dimensions["A"].width = 130
for w in (ws, wc, wt, we):
    for c in w[1]: c.font = Font(bold=True, color="FFFFFF"); c.fill = PatternFill("solid", fgColor="141728")
    for col in "ABCDEFG": w.column_dimensions[col].width = 22
out = Path(sys.argv[1]) if len(sys.argv) > 1 else RAIZ / "ejemplos"; out.mkdir(parents=True, exist_ok=True)
wb.save(out / "datos_prueba_2.xlsx")

# --- JSON equivalente para la app (reusa construir_fichas del script principal)
src = (RAIZ / "scripts" / "generar_fichas.py").read_text(encoding="utf-8").split("# ## 4. Ejecutar")[0]
ns = {"__file__": str(RAIZ / "scripts" / "generar_fichas.py")}; exec(compile(src, "generar_fichas", "exec"), ns)
con = sqlite3.connect(":memory:")
pd.DataFrame(clientes, columns=["id_cliente", "nombre", "base_instalada"]).assign(base_instalada=lambda d: d.base_instalada.eq("Sí")).to_sql("clientes", con, index=False)
vt = pd.DataFrame(ventas, columns=["id_cliente", "n", "fecha", "producto", "valor_cop"]).drop(columns="n"); vt["fecha"] = pd.to_datetime(vt.fecha).dt.strftime("%Y-%m-%d"); vt.to_sql("ventas", con, index=False)
pd.DataFrame(trm, columns=["fecha", "trm"]).assign(fecha=lambda d: pd.to_datetime(d.fecha).dt.strftime("%Y-%m-%d")).to_sql("trm", con, index=False)
res = ns["construir_fichas"](con, HOY)
(out / "fichas_prueba_2.json").write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding="utf-8")
print(res["resumen"], res["calidad"])
alertas_json = {f["id"]: f["alerta"] for f in res["clientes"]}
ok = all((alertas_json.get(e[0]) is True) == (e[6] == "Sí") for e in esperado)
print("Coincide con resultado esperado:", ok, "| clientes:", len(esperado))

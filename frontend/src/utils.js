export const cop = (n) =>
  n == null ? "n/d" : n.toLocaleString("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });

export const usd = (n) =>
  n == null ? "n/d" : n.toLocaleString("es-CO", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

export const fecha = (iso) =>
  new Date(iso + "T00:00:00").toLocaleDateString("es-CO", { day: "numeric", month: "short", year: "numeric" });

export const SEGMENTOS = ["Frecuente", "Ocasional", "Frío"];

// Descarga una lista de objetos como CSV (con BOM para que Excel respete las tildes).
export function descargarCSV(nombre, filas) {
  if (!filas.length) return;
  const columnas = Object.keys(filas[0]);
  const celda = (v) => `"${String(v ?? "").replaceAll('"', '""')}"`;
  const csv = [columnas.join(","), ...filas.map((f) => columnas.map((c) => celda(f[c])).join(","))].join("\n");
  const url = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  a.click();
  URL.revokeObjectURL(url);
}

// Valida que el JSON cargado tenga la forma que genera scripts/generar_fichas.py.
export function validarDatos(d) {
  if (!d || !Array.isArray(d.clientes)) {
    throw new Error("El archivo no tiene la lista «clientes». Genera uno nuevo con scripts/generar_fichas.py.");
  }
  return d;
}

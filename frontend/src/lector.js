import { detectarTabla, filasAObjetos, parsearCSV, construirDatos } from "./cargaDatos.js";
import { validarDatos } from "./utils.js";

const NOMBRES = {
  clientes: "clientes",
  ventas: "ventas",
  productos: "productos",
  trm: "TRM",
  base_instalada: "base instalada",
};
const OPCIONALES = ["productos", "trm", "base_instalada"];
const EFECTO_FALTANTE = {
  productos: "las compras saldrán como «Sin producto»",
  trm: "no habrá valor en USD ni TRM por venta",
  base_instalada: "ningún cliente figurará con base instalada",
};
const MOTIVOS = {
  duplicados: "duplicadas",
  ids_vacios: "sin ID de cliente",
  ids_sin_cliente: "con cliente inexistente",
  sin_trm: "sin TRM del día",
  anuladas: "anuladas",
  fechas_invalidas: "con fecha inválida",
  valores_invalidos: "con cantidad o precio inválido",
  productos_desconocidos: "con producto desconocido",
  monedas_no_cubiertas: "con moneda distinta de COP o USD",
};

const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;
const columnas = (filas) => {
  const c = Object.keys(filas[0] ?? {});
  return c.length ? c.join(", ") : "sin columnas";
};

// Lee archivos .json (ficha ya procesada), .csv o .xlsx y devuelve { datos, detectadas, tablas, archivos }.
// `tablas` (las filas leídas) se guardan en la base local para recalcular cuando cambien los parámetros.
// `registrar(nivel, mensaje)` es opcional: recibe el detalle de cada paso (nombres, tamaños, columnas y conteos;
// nunca los valores de las celdas) para el panel de Registro.
export async function leerArchivos(archivos, opciones, registrar = () => {}) {
  const inicio = performance.now();
  const tablas = {};
  const origen = {};
  const detectadas = [];
  registrar("info", `Carga iniciada: ${archivos.length} archivo(s), ${kb(archivos.reduce((s, a) => s + a.size, 0))} en total`);

  for (const archivo of archivos) {
    const nombre = archivo.name.toLowerCase();
    registrar("info", `Leyendo «${archivo.name}» (${kb(archivo.size)})`);
    try {
      if (nombre.endsWith(".json")) {
        if (archivos.length > 1) throw new Error("Cargue un solo JSON, o varios CSV/Excel, pero no mezclados.");
        const datos = validarDatos(JSON.parse(await archivo.text()));
        registrar("info", `JSON válido: ${datos.clientes.length} clientes ya procesados`);
        registrar("info", `Carga terminada en ${Math.round(performance.now() - inicio)} ms`);
        return { datos, detectadas: [archivo.name], tablas: null, archivos: [{ nombre: archivo.name, tamano: archivo.size }] };
      }

      let hojas;
      if (nombre.endsWith(".csv")) {
        hojas = [{ nombre: archivo.name, filas: parsearCSV(await archivo.text()) }];
      } else if (nombre.endsWith(".xlsx")) {
        const { default: leerExcel } = await import("read-excel-file/browser");
        const libro = await leerExcel(archivo);
        registrar("info", `Excel con ${libro.length} hoja(s): ${libro.map((h) => h.sheet).join(", ")}`);
        hojas = libro.map((h) => ({ nombre: `${archivo.name} › ${h.sheet}`, filas: filasAObjetos(h.data) }));
      } else {
        throw new Error(`«${archivo.name}» no es CSV, Excel (.xlsx) ni JSON. Si es .xls, guárdelo como .xlsx o CSV.`);
      }

      for (const h of hojas) {
        if (!h.filas.length) {
          registrar("aviso", `${h.nombre}: sin filas de datos (se ignora)`);
          continue;
        }
        const tipo = detectarTabla(h.filas);
        if (!tipo) {
          registrar("aviso", `${h.nombre}: no se reconoció el tipo de tabla (se ignora). Columnas: ${columnas(h.filas)}`);
          detectadas.push(`${h.nombre}: no se reconoció (se ignora)`);
          continue;
        }
        if (tablas[tipo]) registrar("aviso", `Ya había una tabla de ${NOMBRES[tipo]} (${origen[tipo]}); se reemplaza por ${h.nombre}`);
        tablas[tipo] = h.filas;
        origen[tipo] = h.nombre;
        registrar("info", `${h.nombre}: tabla de ${NOMBRES[tipo]}, ${h.filas.length} filas, ${Object.keys(h.filas[0]).length} columnas (${columnas(h.filas)})`);
        detectadas.push(`${h.nombre}: ${NOMBRES[tipo]} (${h.filas.length} filas)`);
      }
    } catch (err) {
      registrar("error", `«${archivo.name}»: ${err.message}`);
      throw err;
    }
  }

  for (const t of OPCIONALES) {
    if (!tablas[t]) registrar("aviso", `No se cargó ${NOMBRES[t]} (opcional): ${EFECTO_FALTANTE[t]}`);
  }

  let datos;
  try {
    datos = construirDatos(tablas, opciones);
  } catch (err) {
    registrar("error", `No se pudieron construir las fichas: ${err.message}`);
    throw err;
  }

  const c = datos.calidad;
  registrar("info", `Calidad: ${c.ventas_limpias} de ${c.ventas_totales} ventas válidas`);
  const descartes = Object.entries(MOTIVOS).filter(([k]) => c[k] > 0).map(([k, texto]) => `${c[k]} ${texto}`);
  if (descartes.length) registrar("aviso", `Ventas descartadas o con observación: ${descartes.join("; ")}`);
  const r = datos.resumen;
  registrar(
    "info",
    `Fichas: ${r.clientes} clientes (${Object.entries(r.por_segmento).map(([s, n]) => `${n} ${s.toLowerCase()}`).join(", ")}), ${r.alertas} con ciclo vencido, ${r.base_instalada} con base instalada; corte ${datos.generado}`
  );
  registrar("info", `Carga terminada en ${Math.round(performance.now() - inicio)} ms`);
  return { datos, detectadas, tablas, archivos: archivos.map((a) => ({ nombre: a.name, tamano: a.size })) };
}

// Mismo registro detallado para tablas que ya están en memoria (datos de ejemplo o base local).
export function construirDesdeTablas(tablas, opciones, registrar = () => {}) {
  const inicio = performance.now();
  const datos = construirDatos(tablas, opciones);
  const r = datos.resumen;
  registrar("info", `Fichas recalculadas: ${r.clientes} clientes, ${r.alertas} con ciclo vencido (${Math.round(performance.now() - inicio)} ms)`);
  return datos;
}

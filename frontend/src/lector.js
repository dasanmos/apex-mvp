import { detectarTabla, filasAObjetos, parsearCSV, construirDatos } from "./cargaDatos.js";
import { validarDatos } from "./utils.js";

const NOMBRES = {
  clientes: "clientes",
  ventas: "ventas",
  productos: "productos",
  trm: "TRM",
  base_instalada: "base instalada",
};

// Lee archivos .json (ficha ya procesada), .csv o .xlsx y devuelve { datos, detectadas }.
export async function leerArchivos(archivos, opciones) {
  const tablas = {};
  const detectadas = [];
  for (const archivo of archivos) {
    const nombre = archivo.name.toLowerCase();
    if (nombre.endsWith(".json")) {
      if (archivos.length > 1) throw new Error("Cargue un solo JSON, o varios CSV/Excel, pero no mezclados.");
      return { datos: validarDatos(JSON.parse(await archivo.text())), detectadas: [archivo.name] };
    }
    let hojas;
    if (nombre.endsWith(".csv")) {
      hojas = [{ nombre: archivo.name, filas: parsearCSV(await archivo.text()) }];
    } else if (nombre.endsWith(".xlsx")) {
      const { default: leerExcel } = await import("read-excel-file/browser");
      const libro = await leerExcel(archivo);
      hojas = libro.map((h) => ({ nombre: `${archivo.name} › ${h.sheet}`, filas: filasAObjetos(h.data) }));
    } else {
      throw new Error(`«${archivo.name}» no es CSV, Excel (.xlsx) ni JSON. Si es .xls, guárdelo como .xlsx o CSV.`);
    }
    for (const h of hojas) {
      const tipo = detectarTabla(h.filas);
      if (!tipo) {
        if (h.filas.length) detectadas.push(`${h.nombre}: no se reconoció (se ignora)`);
        continue;
      }
      tablas[tipo] = h.filas;
      detectadas.push(`${h.nombre}: ${NOMBRES[tipo]} (${h.filas.length} filas)`);
    }
  }
  return { datos: construirDatos(tablas, opciones), detectadas };
}

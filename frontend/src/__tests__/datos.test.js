import { describe, expect, it } from "vitest";
import { aDia, construirDatos, detectarSeparador, normalizarEncabezado, numero, parsearCSV } from "../cargaDatos.js";

describe("lectura de números y fechas", () => {
  it("entiende números de Colombia e internacionales", () => {
    expect(numero("1.234.567")).toBe(1234567);
    expect(numero("1.234,50")).toBe(1234.5);
    expect(numero("1234.5")).toBe(1234.5);
    expect(numero("$ 12.500")).toBe(12500);
    expect(numero("15%")).toBe(15);
    expect(numero("")).toBeNull();
    expect(numero("abc")).toBeNull();
  });
  it("acepta AAAA-MM-DD y DD/MM/AAAA y rechaza fechas imposibles", () => {
    expect(aDia("2026-03-01") - aDia("2026-02-28")).toBe(1);
    expect(aDia("01/03/2026")).toBe(aDia("2026-03-01"));
    expect(aDia("2026-02-30")).toBeNull();
    expect(aDia("hola")).toBeNull();
  });
  it("detecta el separador y normaliza encabezados", () => {
    expect(detectarSeparador("a;b;c\n1;2;3")).toBe(";");
    expect(detectarSeparador("a,b,c")).toBe(",");
    expect(normalizarEncabezado(" Cliente ID ")).toBe("cliente_id");
    expect(normalizarEncabezado("Descripción-Ítem")).toBe("descripcion_item");
  });
  it("parsea CSV con comillas y separador ;", () => {
    const f = parsearCSV('Cliente ID;Nombre\nC1;"Ana; Ltda"\nC2;Luis');
    expect(f).toEqual([{ cliente_id: "C1", nombre: "Ana; Ltda" }, { cliente_id: "C2", nombre: "Luis" }]);
  });
});

const venta = (id, cliente, fecha, extra = {}) => ({ venta_id: id, cliente_id: cliente, fecha, producto_id: "P1", cantidad: "1", precio_unitario: "1000", moneda: "COP", estado: "Confirmada", ...extra });
const tablas = (ventas) => ({
  clientes: [{ cliente_id: "C1", nombre_prueba: "Uno" }, { cliente_id: "C2", nombre_prueba: "Dos" }],
  productos: [{ producto_id: "P1", nombre_prueba: "Licencia", precio_lista: "1000" }],
  ventas,
});

describe("construirDatos", () => {
  it("marca alerta cuando se supera el ciclo habitual", () => {
    // C1 compraba cada 30 días y lleva 100 sin comprar; C2 sigue al día y fija el corte.
    const d = construirDatos(tablas([
      venta("1", "C1", "2026-01-01"), venta("2", "C1", "2026-01-31"), venta("3", "C1", "2026-03-02"),
      venta("4", "C2", "2026-06-01"), venta("5", "C2", "2026-07-01"), venta("6", "C2", "2026-07-11"),
    ]));
    const c1 = d.clientes.find((c) => c.id === "C1");
    expect(c1.ciclo_dias).toBe(30);
    expect(c1.alerta).toBe(true);
    expect(c1.dias_retraso).toBeGreaterThan(0);
    expect(d.clientes.find((c) => c.id === "C2").alerta).toBe(false);
  });
  it("cuenta varias líneas del mismo día como una compra al calcular el ciclo", () => {
    const d = construirDatos(tablas([venta("1", "C1", "2026-01-01"), venta("2", "C1", "2026-01-01"), venta("3", "C1", "2026-01-31")]));
    expect(d.clientes[0].ciclo_dias).toBe(30);
  });
  it("descarta y cuenta lo dudoso sin inventar datos", () => {
    const d = construirDatos(tablas([
      venta("1", "C1", "2026-01-01"),
      venta("1", "C1", "2026-01-01"), // duplicada
      venta("2", "", "2026-01-02"), // sin cliente
      venta("3", "C9", "2026-01-02"), // cliente que no existe
      venta("4", "C1", "2026-02-30"), // fecha imposible
      venta("5", "C1", "2026-01-05", { estado: "Anulada" }),
      venta("6", "C1", "2026-01-06", { cantidad: "-2" }),
    ]));
    expect(d.calidad).toMatchObject({ duplicados: 1, ids_vacios: 1, ids_sin_cliente: 1, fechas_invalidas: 1, anuladas: 1, valores_invalidos: 1, ventas_limpias: 1 });
  });
  it("exige clientes y ventas", () => {
    expect(() => construirDatos({ clientes: [], ventas: [] })).toThrow(/Faltan archivos/);
  });
});

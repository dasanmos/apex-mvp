import { describe, expect, it } from "vitest";
import { construirDatos } from "../cargaDatos.js";
import { enriquecer, nivelDe } from "../prioridad.js";
import { pronosticar } from "../pronostico.js";
import { redactar, tipoSugerido } from "../mensajes.js";
import { respuestaLocal } from "../chatLocal.js";

const venta = (id, c, fecha, p = "P1") => ({ venta_id: id, cliente_id: c, fecha, producto_id: p, cantidad: "1", precio_unitario: "1000", moneda: "COP", estado: "Confirmada" });
const base = () =>
  construirDatos({
    clientes: [{ cliente_id: "A", nombre_prueba: "Alfa S.A." }, { cliente_id: "B", nombre_prueba: "Beta" }],
    productos: [{ producto_id: "P1", nombre_prueba: "Licencia" }, { producto_id: "P2", nombre_prueba: "Soporte" }],
    ventas: [
      venta("1", "A", "2026-01-01"), venta("2", "A", "2026-01-31", "P2"), venta("3", "A", "2026-03-02", "P2"),
      venta("4", "B", "2026-06-01"), venta("5", "B", "2026-07-01"), venta("6", "B", "2026-07-11"),
    ],
  });

describe("prioridad y recompra", () => {
  it("el puntaje va de 0 a 100 y el cliente con retraso pesa más", () => {
    const d = enriquecer(base());
    const [a, b] = ["A", "B"].map((id) => d.clientes.find((c) => c.id === id));
    expect(a.prioridad).toBeGreaterThan(b.prioridad);
    for (const c of d.clientes) expect(c.prioridad).toBeGreaterThanOrEqual(0), expect(c.prioridad).toBeLessThanOrEqual(100);
    expect(a.motivos.join(" ")).toMatch(/retraso/);
  });
  it("sugiere el producto más comprado y la próxima compra por el ciclo", () => {
    const a = enriquecer(base()).clientes.find((c) => c.id === "A");
    expect(a.producto_sugerido).toBe("Soporte");
    expect(a.proxima_compra).toBe("2026-04-01");
  });
  it("los niveles cortan en 40 y 70", () => {
    expect([nivelDe(39), nivelDe(40), nivelDe(69), nivelDe(70)]).toEqual(["baja", "media", "media", "alta"]);
  });
});

describe("mensajes y chat local", () => {
  const a = enriquecer(base()).clientes.find((c) => c.id === "A");
  it("redacta sin doble punto y con la firma", () => {
    const t = redactar("recompra", a, null, "David");
    expect(t).toContain("Soy David");
    expect(t).not.toContain("S.A..");
    expect(t).toContain("Soporte");
    expect(tipoSugerido(a, null)).toBe("recompra");
  });
  it("el chat por reglas responde por prioridad y recompra", () => {
    expect(respuestaLocal(a, "¿Qué tan prioritario es?")).toMatch(/prioridad/);
    expect(respuestaLocal(a, "¿Qué le ofrezco?")).toMatch(/Soporte/);
  });
});

describe("pronóstico", () => {
  const serie = (vals) => vals.map((v, i) => ({ mes: `2026-${String(i + 1).padStart(2, "0")}`, ingreso_cop: v }));
  it("proyecta una tendencia creciente 3 meses hacia adelante", () => {
    const p = pronosticar(serie([100, 110, 120, 130, 140, 150]), "2026-06-30");
    expect(p.puntos.map((x) => x.mes)).toEqual(["2026-07", "2026-08", "2026-09"]);
    expect(p.puntos[0].valor).toBe(160);
    expect(p.pendiente).toBeGreaterThan(0);
    expect(p.parcial).toBe(false);
  });
  it("no usa el último mes si el corte es a mitad de mes", () => {
    const p = pronosticar(serie([100, 110, 120, 130, 140, 20]), "2026-06-10");
    expect(p.parcial).toBe(true);
    expect(p.puntos[0].valor).toBe(150);
  });
  it("no inventa con pocos datos y nunca da negativos", () => {
    expect(pronosticar(serie([1, 2, 3]), "2026-03-31")).toBeNull();
    const p = pronosticar(serie([100, 60, 30, 10, 5, 1]), "2026-06-30");
    p.puntos.forEach((x) => expect(x.min).toBeGreaterThanOrEqual(0));
  });
});

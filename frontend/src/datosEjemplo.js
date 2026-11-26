// Datos de ejemplo 100 % sintéticos, generados en el navegador. Sirven para la demo sin subir ningún archivo.
// Traen a propósito algunos errores (duplicados, fechas imposibles, monedas sin TRM) para que se vea el
// chequeo de calidad. Siempre salen iguales (semilla fija) y con la fecha de corte de hoy.

function azar(semilla) {
  let s = semilla >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const MS_DIA = 86400000;
const iso = (dia) => new Date(dia * MS_DIA).toISOString().slice(0, 10);

const PRODUCTOS = [
  ["P01", "Panel solar 550 W", 1_150_000, "COP"],
  ["P02", "Inversor híbrido 5 kW", 6_800_000, "COP"],
  ["P03", "Batería de litio 10 kWh", 21_500_000, "COP"],
  ["P04", "Mantenimiento preventivo", 950_000, "COP"],
  ["P05", "Licencia de monitoreo (anual)", 420, "USD"],
  ["P06", "Cargador para vehículo eléctrico", 4_300_000, "COP"],
  ["P07", "Auditoría energética", 2_600_000, "COP"],
  ["P08", "Soporte remoto (anual)", 310, "USD"],
];

const PRIMERO = ["Comercial", "Industrias", "Distribuidora", "Inversiones", "Agro", "Clínica", "Hotel", "Colegio", "Logística", "Textiles", "Constructora", "Alimentos"];
const SEGUNDO = ["Andina", "del Valle", "Aburrá", "La Ceiba", "Montaña Verde", "Río Claro", "El Poblado", "Santa Elena", "Los Cerros", "Altamira", "San Javier", "Bellavista"];
const TIPO = ["S.A.S.", "Ltda.", "S.A.", "& Cía."];

export function generarEjemplo({ clientes: nClientes = 60, semilla = 2026 } = {}) {
  const r = azar(semilla);
  const entero = (a, b) => a + Math.floor(r() * (b - a + 1));
  const elegir = (xs) => xs[Math.floor(r() * xs.length)];
  const hoy = Math.floor(Date.now() / MS_DIA);
  const inicio = hoy - 730;

  const productos = PRODUCTOS.map(([producto_id, nombre_prueba, precio_lista, moneda]) => ({ producto_id, nombre_prueba, precio_lista, moneda }));

  // TRM: caminata aleatoria en días hábiles alrededor de 4.000 COP por dólar.
  const trm = [];
  let tasa = 4050;
  for (let d = inicio - 15; d <= hoy; d++) {
    tasa = Math.min(4700, Math.max(3600, tasa + (r() - 0.5) * 38));
    const semana = new Date(d * MS_DIA).getUTCDay();
    if (semana !== 0 && semana !== 6) trm.push({ fecha: iso(d), cop_por_usd: Math.round(tasa * 100) / 100 });
  }

  const usados = new Set();
  const clientes = [];
  for (let i = 1; i <= nClientes; i++) {
    let nombre;
    do nombre = `${elegir(PRIMERO)} ${elegir(SEGUNDO)} ${elegir(TIPO)}`;
    while (usados.has(nombre));
    usados.add(nombre);
    clientes.push({ cliente_id: `C${String(i).padStart(3, "0")}`, nombre_prueba: nombre, fecha_alta: iso(inicio - entero(0, 900)) });
  }

  const ventas = [];
  let n = 1;
  const venta = (cliente_id, dia, [producto_id, , precio, moneda], extra = {}) =>
    ventas.push({
      venta_id: `V${String(n++).padStart(5, "0")}`,
      cliente_id,
      fecha: iso(dia),
      producto_id,
      cantidad: producto_id === "P01" ? entero(4, 40) : entero(1, 3),
      precio_unitario: Math.round(precio * (0.92 + r() * 0.16)),
      moneda,
      descuento_pct: r() < 0.25 ? elegir([5, 10, 15]) : 0,
      estado: r() < 0.02 ? "Anulada" : "Confirmada",
      ...extra,
    });

  for (const c of clientes) {
    const ciclo = entero(18, 130); // ciclo propio de cada cliente
    // Algunos clientes llevan mucho tiempo sin comprar (fríos); otros, poco.
    let dia = hoy - (r() < 0.12 ? entero(190, 320) : entero(0, Math.round(ciclo * 2.1)));
    const favoritos = [elegir(PRODUCTOS), elegir(PRODUCTOS)];
    while (dia > inicio) {
      const lineas = r() < 0.3 ? 2 : 1; // a veces un pedido trae dos productos el mismo día
      for (let k = 0; k < lineas; k++) venta(c.cliente_id, dia, r() < 0.7 ? favoritos[k % 2] : elegir(PRODUCTOS));
      dia -= Math.max(3, Math.round(ciclo * (0.75 + r() * 0.5)));
    }
  }
  ventas.sort((a, b) => a.fecha.localeCompare(b.fecha));

  // Errores sembrados a propósito para el módulo de calidad.
  ventas.push({ ...ventas[10] }, { ...ventas[42] }); // duplicados
  const base = ventas[ventas.length - 5];
  ventas.push(
    { ...base, venta_id: `V${n++}`, cliente_id: "" },
    { ...base, venta_id: `V${n++}`, cliente_id: "C999" },
    { ...base, venta_id: `V${n++}`, fecha: "2026-02-30" },
    { ...base, venta_id: `V${n++}`, cantidad: -2 },
    { ...base, venta_id: `V${n++}`, moneda: "EUR" }
  );

  // Base instalada: equipos o servicios con fecha de vencimiento (algunos vencen este mes).
  const base_instalada = [];
  let b = 1;
  for (const c of clientes) {
    if (r() > 0.4) continue;
    const ini = hoy - entero(60, 700);
    base_instalada.push({
      instalacion_id: `I${String(b++).padStart(4, "0")}`,
      cliente_id: c.cliente_id,
      producto_id: elegir(["P02", "P03", "P05", "P06", "P08"]),
      unidades: entero(1, 4),
      fecha_inicio: iso(ini),
      fecha_fin: iso(hoy + entero(-45, 240)),
    });
  }

  return { clientes, ventas, productos, trm, base_instalada };
}

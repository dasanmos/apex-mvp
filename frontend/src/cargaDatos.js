// Convierte tablas CSV/Excel (clientes, ventas, productos, TRM, base instalada) en el mismo JSON
// que genera scripts/generar_fichas.py. Todo corre en el navegador: ningún dato sale del equipo.

export const PARAMS_POR_DEFECTO = {
  umbral_frio_dias: 180, // supuesto del equipo: sin compras en 180 días = Frío
  min_compras_frecuente: 4, // supuesto del equipo: 4 o más compras en 12 meses = Frecuente
  factor_ciclo: 1.0, // alerta si días sin compra > ciclo habitual × factor
  fecha_corte: null, // "AAAA-MM-DD"; si es null se usa la última venta
};

// ---------- CSV ----------
// Excel en español guarda los CSV con «;» (la coma es el separador decimal). Se detecta por la primera línea.
export function detectarSeparador(texto) {
  const primera = texto.slice(0, texto.search(/\r?\n|$/));
  const cuenta = { ",": 0, ";": 0, "\t": 0 };
  let entreComillas = false;
  for (const c of primera) {
    if (c === '"') entreComillas = !entreComillas;
    else if (!entreComillas && c in cuenta) cuenta[c]++;
  }
  const [sep, n] = Object.entries(cuenta).sort((a, b) => b[1] - a[1])[0];
  return n > 0 ? sep : ",";
}

export function parsearCSV(texto) {
  const t = texto.replace(/^﻿/, "");
  const sep = detectarSeparador(t);
  const filas = [];
  let fila = [];
  let celda = "";
  let entreComillas = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (entreComillas) {
      if (c === '"' && t[i + 1] === '"') {
        celda += '"';
        i++;
      } else if (c === '"') entreComillas = false;
      else celda += c;
    } else if (c === '"') entreComillas = true;
    else if (c === sep) {
      fila.push(celda);
      celda = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && t[i + 1] === "\n") i++;
      fila.push(celda);
      celda = "";
      if (fila.some((x) => x !== "")) filas.push(fila);
      fila = [];
    } else celda += c;
  }
  fila.push(celda);
  if (fila.some((x) => x !== "")) filas.push(fila);
  return filasAObjetos(filas);
}

// «Cliente ID», «cliente_id» y «CLIENTE-ID» son la misma columna: minúsculas, sin tildes, con guion bajo.
export const normalizarEncabezado = (h) =>
  String(h ?? "")
    .trim()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");

// Matriz (primera fila = encabezados) → lista de objetos.
export function filasAObjetos(matriz) {
  if (!matriz.length) return [];
  const enc = matriz[0].map(normalizarEncabezado);
  return matriz.slice(1).map((f) => Object.fromEntries(enc.map((h, i) => [h, f[i] ?? ""])));
}

// ---------- Detección del tipo de tabla por sus encabezados ----------
const FIRMAS = {
  ventas: ["venta_id", "cliente_id", "cantidad", "precio_unitario"],
  clientes: ["cliente_id", "fecha_alta"],
  productos: ["producto_id", "precio_lista"],
  trm: ["fecha", "cop_por_usd"],
  base_instalada: ["instalacion_id", "fecha_inicio"],
};

export function detectarTabla(filas) {
  if (!filas.length) return null;
  const cols = new Set(Object.keys(filas[0]));
  // Se prueba en este orden porque «ventas» y «clientes» comparten cliente_id.
  for (const tipo of ["ventas", "base_instalada", "productos", "trm", "clientes"]) {
    if (FIRMAS[tipo].every((c) => cols.has(c))) return tipo;
  }
  return null;
}

// ---------- Utilidades ----------
const MS_DIA = 86400000;
const esIso = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s);

// Fechas aceptadas: AAAA-MM-DD (con o sin hora), DD/MM/AAAA o DD-MM-AAAA, y celdas de fecha de Excel.
// "2026-02-30" se rechaza (el motor de fechas la «corrige», aquí no).
export function aDia(valor) {
  // read-excel-file entrega las fechas a medianoche UTC: se leen en UTC para no correrlas un día en Colombia.
  if (valor instanceof Date) return Number.isNaN(valor.getTime()) ? null : Math.floor(Date.UTC(valor.getUTCFullYear(), valor.getUTCMonth(), valor.getUTCDate()) / MS_DIA);
  const s = String(valor ?? "").trim();
  let a, m, d;
  if (esIso(s.slice(0, 10))) [a, m, d] = s.slice(0, 10).split("-").map(Number);
  else {
    const r = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})(?:\s|$)/.exec(s);
    if (!r) return null;
    [d, m, a] = [Number(r[1]), Number(r[2]), Number(r[3])];
  }
  const t = Date.UTC(a, m - 1, d);
  const f = new Date(t);
  if (f.getUTCFullYear() !== a || f.getUTCMonth() !== m - 1 || f.getUTCDate() !== d) return null;
  return t / MS_DIA;
}
const aIso = (dia) => new Date(dia * MS_DIA).toISOString().slice(0, 10);

// Números en formato de Colombia o internacional: "1.234.567", "1.234,50", "1234.5", "$ 12.500", "15%".
export function numero(v) {
  if (v === "" || v == null) return null;
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  let s = String(v).trim().replace(/[\s$%]|COP|USD/gi, "");
  if (!s) return null;
  const coma = s.lastIndexOf(",");
  const punto = s.lastIndexOf(".");
  if (coma >= 0 && punto >= 0) {
    // El último separador es el decimal.
    s = coma > punto ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
  } else if (coma >= 0) {
    s = /^-?[1-9]\d{0,2}(,\d{3}){2,}$/.test(s) ? s.replace(/,/g, "") : s.replace(",", ".");
  } else if (/^-?[1-9]\d{0,2}(\.\d{3})+$/.test(s)) {
    s = s.replace(/\./g, ""); // "12.500" o "1.234.567": puntos de miles
  }
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}
const mediana = (xs) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

// ---------- Construcción de fichas ----------
export function construirDatos(tablas, opciones = {}) {
  const p = { ...PARAMS_POR_DEFECTO, ...opciones };
  const faltan = ["clientes", "ventas"].filter((t) => !tablas[t]?.length);
  if (faltan.length) throw new Error(`Faltan archivos obligatorios: ${faltan.join(" y ")}.`);

  const clientes = new Map();
  for (const c of tablas.clientes) {
    const id = String(c.cliente_id ?? "").trim();
    if (id) clientes.set(id, c.nombre_prueba || c.nombre || id);
  }
  const productos = new Map((tablas.productos ?? []).map((x) => [String(x.producto_id).trim(), x.nombre_prueba || x.nombre || x.producto_id]));
  const hayProductos = productos.size > 0;

  // TRM por día; para fechas sin dato (fines de semana) se usa la última anterior, máximo 10 días atrás.
  const trmPorDia = new Map();
  for (const r of tablas.trm ?? []) {
    const d = aDia(r.fecha);
    const v = numero(r.cop_por_usd);
    if (d != null && v) trmPorDia.set(d, v);
  }
  const trmEn = (dia) => {
    for (let k = 0; k <= 10; k++) if (trmPorDia.has(dia - k)) return trmPorDia.get(dia - k);
    return null;
  };

  // --- Chequeo de calidad y limpieza ---
  const calidad = {
    ventas_totales: tablas.ventas.length,
    duplicados: 0,
    ids_vacios: 0,
    ids_sin_cliente: 0,
    sin_trm: 0,
    anuladas: 0,
    fechas_invalidas: 0,
    valores_invalidos: 0,
    productos_desconocidos: 0,
    monedas_no_cubiertas: 0,
  };
  const vistos = new Set();
  const limpias = [];
  for (const v of tablas.ventas) {
    const idVenta = String(v.venta_id ?? "").trim();
    if (idVenta && vistos.has(idVenta)) {
      calidad.duplicados++;
      continue;
    }
    if (idVenta) vistos.add(idVenta);

    const id = String(v.cliente_id ?? "").trim();
    if (!id) {
      calidad.ids_vacios++;
      continue;
    }
    if (!clientes.has(id)) {
      calidad.ids_sin_cliente++;
      continue;
    }
    if (String(v.estado ?? "Confirmada").trim().toLowerCase() === "anulada") {
      calidad.anuladas++;
      continue;
    }
    const dia = aDia(v.fecha);
    if (dia == null) {
      calidad.fechas_invalidas++;
      continue;
    }
    const cantidad = numero(v.cantidad);
    const precio = numero(v.precio_unitario);
    if (cantidad == null || cantidad <= 0 || precio == null || precio < 0) {
      calidad.valores_invalidos++;
      continue;
    }
    const moneda = String(v.moneda ?? "COP").trim().toUpperCase();
    if (moneda !== "COP" && moneda !== "USD") {
      calidad.monedas_no_cubiertas++;
      continue;
    }
    const idProd = String(v.producto_id ?? "").trim();
    if (hayProductos && !productos.has(idProd)) {
      calidad.productos_desconocidos++;
      continue;
    }
    const trm = trmEn(dia);
    const bruto = cantidad * precio * (1 - (numero(v.descuento_pct) ?? 0) / 100);
    let valorCop;
    let valorUsd;
    if (moneda === "USD") {
      if (!trm) {
        calidad.sin_trm++;
        continue;
      }
      valorUsd = bruto;
      valorCop = bruto * trm;
    } else {
      valorCop = bruto;
      valorUsd = trm ? bruto / trm : null;
      if (!trm) calidad.sin_trm++; // se conserva: solo queda sin valor en USD
    }
    limpias.push({ id, dia, producto: productos.get(idProd) ?? (idProd || "Sin producto"), valorCop, trm, valorUsd });
  }
  calidad.ventas_limpias = limpias.length;

  // --- Corte, base instalada y fichas ---
  // reduce y no Math.max(...): con cientos de miles de ventas el spread desborda la pila.
  const corte = p.fecha_corte ? aDia(p.fecha_corte) : limpias.length ? limpias.reduce((m, x) => (x.dia > m ? x.dia : m), -Infinity) : aDia(new Date());
  if (corte == null) throw new Error("La fecha de corte no es válida (use AAAA-MM-DD).");

  const conBase = new Set();
  for (const b of tablas.base_instalada ?? []) {
    const ini = aDia(b.fecha_inicio);
    const fin = b.fecha_fin ? aDia(b.fecha_fin) : Infinity;
    if (ini != null && ini <= corte && (fin ?? Infinity) >= corte) conBase.add(String(b.cliente_id).trim());
  }

  const porCliente = new Map();
  for (const v of limpias) {
    if (v.dia > corte) continue;
    if (!porCliente.has(v.id)) porCliente.set(v.id, []);
    porCliente.get(v.id).push(v);
  }

  const fichas = [];
  for (const [id, hist] of porCliente) {
    hist.sort((a, b) => a.dia - b.dia);
    const ultima = hist[hist.length - 1].dia;
    const diasSin = corte - ultima;
    // Ciclo = mediana de días entre fechas distintas de compra (varias líneas el mismo día cuentan una vez).
    const fechas = [...new Set(hist.map((h) => h.dia))];
    const ciclo = mediana(fechas.slice(1).map((d, i) => d - fechas[i]));
    // Una «compra» es un día con compras (un pedido con 4 productos no vuelve «Frecuente» a nadie).
    const n12 = fechas.filter((d) => d > corte - 365).length;
    const segmento = diasSin > p.umbral_frio_dias ? "Frío" : n12 >= p.min_compras_frecuente ? "Frecuente" : "Ocasional";
    const alerta = ciclo != null && diasSin > ciclo * p.factor_ciclo;
    const total = hist.reduce((s, h) => s + h.valorCop, 0);
    fichas.push({
      id,
      nombre: clientes.get(id),
      segmento,
      base_instalada: conBase.has(id),
      ultima_compra: aIso(ultima),
      dias_sin_compra: diasSin,
      ciclo_dias: ciclo,
      dias_retraso: alerta ? Math.round(diasSin - ciclo) : 0,
      alerta,
      n_compras: fechas.length,
      n_lineas: hist.length,
      compras_12m: n12,
      total_cop: Math.round(total),
      ticket_promedio_cop: Math.round(total / fechas.length),
      compras: hist.map((h) => ({
        fecha: aIso(h.dia),
        producto: h.producto,
        valor_cop: Math.round(h.valorCop),
        trm: h.trm,
        valor_usd: h.valorUsd == null ? null : Math.round(h.valorUsd * 100) / 100,
      })),
    });
  }
  fichas.sort((a, b) => a.id.localeCompare(b.id));

  const panel = construirPanel({ limpias, fichas, corte, trmPorDia, trmEn, base: tablas.base_instalada ?? [], clientes, productos });

  return {
    generado: aIso(corte),
    datos: "cargados desde archivos (procesados en el navegador)",
    parametros: {
      umbral_frio_dias: p.umbral_frio_dias,
      min_compras_frecuente: p.min_compras_frecuente,
      factor_ciclo: p.factor_ciclo,
    },
    resumen: {
      clientes: fichas.length,
      alertas: fichas.filter((f) => f.alerta).length,
      por_segmento: Object.fromEntries(["Frecuente", "Ocasional", "Frío"].map((s) => [s, fichas.filter((f) => f.segmento === s).length])),
      base_instalada: fichas.filter((f) => f.base_instalada).length,
    },
    calidad,
    panel,
    clientes: fichas,
  };
}

// ---------- Datos del panel (dashboard): series mensuales, TRM, vencimientos y rankings ----------
function construirPanel({ limpias, fichas, corte, trmPorDia, trmEn, base, clientes, productos }) {
  const mesDe = (dia) => aIso(dia).slice(0, 7);
  const fc = new Date(corte * MS_DIA);
  const meses = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(Date.UTC(fc.getUTCFullYear(), fc.getUTCMonth() - i, 1));
    meses.push(d.toISOString().slice(0, 7));
  }
  // «compras» = días con compra por cliente (igual que en las fichas), no líneas de venta.
  const acum = new Map(meses.map((m) => [m, { mes: m, ingreso_cop: 0, compras: new Set(), clientes: new Set() }]));
  const porProducto = new Map();
  for (const v of limpias) {
    if (v.dia > corte) continue;
    const a = acum.get(mesDe(v.dia));
    if (!a) continue;
    a.ingreso_cop += v.valorCop;
    a.compras.add(`${v.id}|${v.dia}`);
    a.clientes.add(v.id);
    const q = porProducto.get(v.producto) ?? { producto: v.producto, ingreso_cop: 0, compras: 0 };
    q.ingreso_cop += v.valorCop;
    q.compras += 1;
    porProducto.set(v.producto, q);
  }
  const mensual = meses.map((m) => {
    const a = acum.get(m);
    return { mes: m, ingreso_cop: Math.round(a.ingreso_cop), compras: a.compras.size, clientes: a.clientes.size };
  });
  const ultimo = mensual[mensual.length - 1];
  const previo = mensual[mensual.length - 2];

  // TRM: últimos 90 días hasta el corte.
  const dias = [...trmPorDia.keys()].filter((d) => d <= corte && d > corte - 90).sort((a, b) => a - b);
  const trm = dias.map((d) => ({ fecha: aIso(d), valor: trmPorDia.get(d) }));
  const trmActual = trmEn(corte);
  const trmAntes = trmEn(corte - 30);

  // Servicios o licencias de la base instalada que vencen pronto (o vencieron hace poco).
  const vencimientos = [];
  for (const b of base) {
    const ini = aDia(b.fecha_inicio);
    const fin = b.fecha_fin ? aDia(b.fecha_fin) : null;
    const id = String(b.cliente_id ?? "").trim();
    if (ini == null || fin == null || ini > corte || !clientes.has(id)) continue;
    const dias = fin - corte;
    if (dias < -365 || dias > 365) continue;
    vencimientos.push({
      cliente_id: id,
      nombre: clientes.get(id),
      producto: productos.get(String(b.producto_id ?? "").trim()) ?? (b.producto_id || "Servicio"),
      unidades: numero(b.unidades) ?? 1,
      fecha_fin: aIso(fin),
      dias,
    });
  }
  vencimientos.sort((a, b) => a.dias - b.dias);

  return {
    mensual,
    kpis: {
      compras_12m: mensual.reduce((s, m) => s + m.compras, 0),
      ingreso_12m: mensual.reduce((s, m) => s + m.ingreso_cop, 0),
      ingreso_mes: ultimo.ingreso_cop,
      mes: ultimo.mes,
      var_ingreso_pct: previo.ingreso_cop ? ((ultimo.ingreso_cop - previo.ingreso_cop) / previo.ingreso_cop) * 100 : null,
      con_ciclo: fichas.filter((f) => f.ciclo_dias != null).length,
      trm_actual: trmActual,
      trm_var_30d_pct: trmActual && trmAntes ? ((trmActual - trmAntes) / trmAntes) * 100 : null,
      vencen_30: vencimientos.filter((v) => v.dias >= 0 && v.dias <= 30).length,
      vencidos_recientes: vencimientos.filter((v) => v.dias < 0 && v.dias >= -30).length,
    },
    trm,
    vencimientos,
    top_clientes: [...fichas].sort((a, b) => b.total_cop - a.total_cop).slice(0, 5).map((f) => ({ id: f.id, nombre: f.nombre, total_cop: f.total_cop })),
    top_productos: [...porProducto.values()].sort((a, b) => b.ingreso_cop - a.ingreso_cop).slice(0, 5).map((q) => ({ ...q, ingreso_cop: Math.round(q.ingreso_cop) })),
  };
}

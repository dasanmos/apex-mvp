// Puntaje de prioridad (0–100): a quién contactar primero. Se calcula en el navegador con las fichas y los vencimientos.
//   Retraso frente al ciclo habitual ..... hasta 40   (si el ciclo está vencido: mínimo 15)
//   Valor del cliente (total comprado) ... hasta 25   (posición entre todos los clientes)
//   Servicio por vencer o vencido ........ hasta 25
//   Tipo de cliente ...................... Frecuente 10 · Ocasional 6 · Frío 3
export const PESOS = { retraso: 40, valor: 25, vencimiento: 25, segmento: { Frecuente: 10, Ocasional: 6, Frío: 3 } };

export const nivelDe = (p) => (p >= 70 ? "alta" : p >= 40 ? "media" : "baja");
export const ETIQUETA_NIVEL = { alta: "Alta", media: "Media", baja: "Baja" };

const sumarDias = (iso, dias) => {
  const d = new Date(iso + "T12:00:00");
  d.setDate(d.getDate() + Math.round(dias));
  return d.toISOString().slice(0, 10);
};

// Producto que más compra el cliente (empata por el más reciente) y cuándo le tocaría volver a comprar.
export function sugerirRecompra(c) {
  const proxima = c.ciclo_dias != null ? sumarDias(c.ultima_compra, c.ciclo_dias) : null;
  const cuenta = new Map();
  c.compras.forEach((x, i) => {
    const e = cuenta.get(x.producto) ?? { n: 0, ultima: -1 };
    cuenta.set(x.producto, { n: e.n + 1, ultima: i });
  });
  const [producto, e] = [...cuenta.entries()].sort((a, b) => b[1].n - a[1].n || b[1].ultima - a[1].ultima)[0] ?? [null, null];
  return { proxima_compra: proxima, producto_sugerido: producto, producto_veces: e?.n ?? 0, producto_de: c.compras.length };
}

export function enriquecer(datos) {
  if (!datos?.clientes) return datos;
  // Vencimiento más urgente por cliente: de hace 60 días a 90 días hacia adelante.
  const venc = new Map();
  for (const v of datos.panel?.vencimientos ?? []) {
    if (v.dias < -60 || v.dias > 90) continue;
    const previo = venc.get(v.cliente_id);
    if (!previo || v.dias < previo.dias) venc.set(v.cliente_id, v);
  }
  const totales = datos.clientes.map((c) => c.total_cop).sort((a, b) => a - b);
  const percentil = (t) => {
    // posición del total entre todos (0 a 1), con búsqueda binaria
    let lo = 0, hi = totales.length;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      totales[m] <= t ? (lo = m + 1) : (hi = m);
    }
    return totales.length > 1 ? (lo - 1) / (totales.length - 1) : 1;
  };

  let altas = 0;
  const clientes = datos.clientes.map((c) => {
    const v = venc.get(c.id) ?? null;
    const motivos = [];
    let p = 0;
    if (c.alerta) {
      const rel = Math.min(1, c.dias_retraso / Math.max(c.ciclo_dias || 30, 1));
      p += 15 + (PESOS.retraso - 15) * rel;
      motivos.push(`${c.dias_retraso} días de retraso frente a su ciclo`);
    }
    const valor = percentil(c.total_cop);
    p += PESOS.valor * valor;
    if (valor >= 0.8) motivos.push("cliente de alto valor");
    if (v) {
      p += v.dias <= 30 ? PESOS.vencimiento - (v.dias > 15 ? 5 : 0) : 10;
      motivos.push(v.dias < 0 ? `${v.producto} venció hace ${-v.dias} días` : v.dias === 0 ? `${v.producto} vence hoy` : `${v.producto} vence en ${v.dias} días`);
    }
    p += PESOS.segmento[c.segmento] ?? 0;
    const prioridad = Math.max(0, Math.min(100, Math.round(p)));
    if (prioridad >= 70) altas++;
    return { ...c, ...sugerirRecompra(c), prioridad, nivel: nivelDe(prioridad), motivos, venc_proximo: v };
  });
  return { ...datos, clientes, resumen: { ...datos.resumen, prioridad_alta: altas } };
}

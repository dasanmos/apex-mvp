import { cop, fecha } from "./utils.js";

export const SUGERENCIAS = [
  "¿Por qué está en alerta?",
  "¿Qué ha comprado?",
  "¿Cuándo tocaba la siguiente compra?",
  "¿Cuánto ha comprado en total?",
  "¿Qué le ofrezco?",
  "¿Qué tan prioritario es?",
];

const sumarDias = (iso, dias) => {
  const d = new Date(iso + "T12:00:00");
  d.setDate(d.getDate() + Math.round(dias));
  return d.toISOString().slice(0, 10);
};

// Respuestas por reglas: funcionan sin internet y sin enviar datos a ningún servicio.
export function respuestaLocal(f, pregunta) {
  const q = pregunta.toLowerCase();
  const tiene = (...palabras) => palabras.some((p) => q.includes(p));
  const ciclo = f.ciclo_dias != null ? Math.round(f.ciclo_dias) : null;

  if (tiene("alerta", "vencid", "por qué", "por que", "porque", "contactar")) {
    if (ciclo == null) return `${f.nombre} solo tiene una compra, así que todavía no se puede calcular su ciclo habitual.`;
    if (!f.alerta)
      return `${f.nombre} no tiene alerta: lleva ${f.dias_sin_compra} días sin comprar y su ciclo habitual es de ${ciclo} días.`;
    return `${f.nombre} suele comprar cada ${ciclo} días y lleva ${f.dias_sin_compra} sin hacerlo, o sea ${f.dias_retraso} días de retraso. Conviene contactarlo.`;
  }
  if (tiene("ofrezco", "ofrecer", "sugier", "recomien", "recompra", "qué le vendo", "que le vendo")) {
    if (!f.producto_sugerido) return "Todavía no hay historial suficiente para sugerir un producto.";
    const cuando = f.proxima_compra ? ` Por su ciclo, le tocaría volver a comprar hacia el ${fecha(f.proxima_compra)}.` : "";
    return `Lo más natural es ofrecerle ${f.producto_sugerido}: es lo que más ha comprado (${f.producto_veces} de ${f.producto_de} compras).${cuando}`;
  }
  if (tiene("prioridad", "prioritari", "urgente", "primero")) {
    if (f.prioridad == null) return "Esta ficha no trae puntaje de prioridad.";
    const por = f.motivos?.length ? ` Motivos: ${f.motivos.join("; ")}.` : "";
    return `${f.nombre} tiene prioridad ${f.nivel} (${f.prioridad} de 100).${por}`;
  }
  if (tiene("vence", "licencia", "servicio", "renov")) {
    const v = f.venc_proximo;
    return v ? `Su servicio ${v.producto} ${v.dias < 0 ? `venció hace ${-v.dias} días` : `vence en ${v.dias} días`} (${fecha(v.fecha_fin)}). Conviene escribirle con el mensaje de vencimiento.` : "No hay servicios por vencer en los próximos 90 días para este cliente.";
  }
  if (tiene("siguiente", "cuándo", "cuando", "próxima", "proxima", "tocaba")) {
    if (ciclo == null) return "Con una sola compra no se puede estimar la siguiente.";
    return `Por su ciclo de ${ciclo} días, la siguiente compra tocaba hacia el ${fecha(sumarDias(f.ultima_compra, ciclo))}.`;
  }
  if (tiene("trm", "dólar", "dolar", "usd")) {
    const c = f.compras[f.compras.length - 1];
    return c?.trm ? `En su última compra la TRM fue ${Math.round(c.trm)} y el valor equivale a unos USD ${Math.round(c.valor_usd)}.` : "No hay TRM para su última compra.";
  }
  if (tiene("total", "gast", "cuánto", "cuanto", "valor", "ticket")) {
    return `${f.nombre} ha comprado ${cop(f.total_cop)} en ${f.n_compras} compras, con un ticket promedio de ${cop(f.ticket_promedio_cop)}.`;
  }
  if (tiene("compr", "vend", "producto", "histor")) {
    const productos = [...new Set(f.compras.map((c) => c.producto))].join(", ");
    return `Ha comprado ${f.n_compras} veces (${productos}). La última fue el ${fecha(f.ultima_compra)}.`;
  }
  if (tiene("segmento", "frío", "frio", "frecuente", "ocasional", "base")) {
    return `${f.nombre} está en el segmento ${f.segmento}${f.base_instalada ? " y es parte de la base instalada" : ""}. Tuvo ${f.compras_12m} compras en los últimos 12 meses.`;
  }
  return "Puedo responder sobre alertas, compras, totales, segmento, ciclo, TRM, prioridad, vencimientos y qué ofrecerle a este cliente. Prueba con una de las sugerencias.";
}

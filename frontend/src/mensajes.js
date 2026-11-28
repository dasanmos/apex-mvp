import { fecha } from "./utils.js";

// Mensajes de contacto listos para enviar. Son borradores: el equipo los revisa y los envía desde su propio WhatsApp o correo.
export const TIPOS = [
  ["recompra", "Recompra"],
  ["vencimiento", "Vencimiento"],
  ["seguimiento", "Seguimiento"],
];

export function tipoSugerido(cliente, venc) {
  if (venc) return "vencimiento";
  return cliente.alerta ? "recompra" : "seguimiento";
}

export function redactar(tipo, cliente, venc, firma) {
  const quien = (firma || "").trim() || "[su nombre]";
  const saludo = `Hola, equipo de ${cliente.nombre.replace(/\.+$/, "")}. Soy ${quien} de Green Services and Solutions.`;
  const cierre = `Quedo atento. ¡Gracias!`;
  if (tipo === "vencimiento") {
    const v = venc ?? cliente.venc_proximo;
    if (!v) return redactar("seguimiento", cliente, null, firma);
    const cuando = v.dias < 0 ? `venció el ${fecha(v.fecha_fin)} (hace ${-v.dias} días)` : v.dias === 0 ? `vence hoy, ${fecha(v.fecha_fin)}` : `vence el ${fecha(v.fecha_fin)} (en ${v.dias} días)`;
    return `${saludo}\n\nRevisando su servicio ${v.producto}${v.unidades ? ` (${v.unidades} unidades)` : ""}, vimos que ${cuando}. Podemos gestionar la renovación para que no tenga interrupciones.\n\n¿Le parece si lo coordinamos esta semana?\n\n${cierre}`;
  }
  if (tipo === "recompra") {
    const ciclo = cliente.ciclo_dias != null ? `habitualmente nos compra cada ${Math.round(cliente.ciclo_dias)} días` : "solemos acompañarlo con sus compras";
    return `${saludo}\n\nRevisando su historial, vimos que su última compra fue el ${fecha(cliente.ultima_compra)} y ${ciclo}. Queremos asegurarnos de que tenga todo lo que necesita.\n\n${cliente.producto_sugerido ? `Por lo que más nos ha comprado, podemos prepararle una cotización de ${cliente.producto_sugerido}. ¿Le parece?` : "¿Le preparamos una cotización o le ayudamos con algo en particular?"}\n\n${cierre}`;
  }
  return `${saludo}\n\nQueríamos saludarlo y saber cómo les ha ido con nuestros servicios. Si necesitan apoyo, una cotización o ajustar algo, con gusto los acompañamos.\n\n${cierre}`;
}

export const asuntoDe = (tipo, cliente) =>
  tipo === "vencimiento" ? `Renovación de su servicio · ${cliente.nombre}` : tipo === "recompra" ? `¿Le ayudamos con su próximo pedido? · ${cliente.nombre}` : `Seguimiento · ${cliente.nombre}`;

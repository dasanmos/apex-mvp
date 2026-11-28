import { descargarCSV } from "../utils.js";

// [clave, título, qué hace la app, cómo corregirlo en el archivo, gravedad si hay filas: alta | media | info]
const FILAS = [
  ["ventas_totales", "Ventas leídas", "Filas de ventas antes de limpiar.", "", "info"],
  ["duplicados", "Duplicados", "Misma venta repetida: se elimina una de las copias.", "Revise que «venta_id» no se repita al exportar (por ejemplo, al unir varios archivos).", "media"],
  ["ids_vacios", "Ventas sin ID de cliente", "No se pueden asignar a ninguna ficha: se descartan.", "Complete la columna «cliente_id» en el sistema de origen.", "alta"],
  ["ids_sin_cliente", "ID que no existe en clientes", "Se descartan hasta confirmar el identificador único.", "Agregue esos clientes al archivo de clientes o corrija el «cliente_id» de la venta.", "alta"],
  ["anuladas", "Ventas anuladas", "Se excluyen: no cuentan como compra.", "Normal: no requiere acción, salvo que haya anuladas por error.", "info"],
  ["fechas_invalidas", "Fecha inválida", "Se aíslan para revisión; no se inventa la fecha.", "Use AAAA-MM-DD o DD/MM/AAAA y revise fechas imposibles como 30/02.", "alta"],
  ["valores_invalidos", "Cantidad o precio inválido", "Cantidad negativa o precio vacío: se aíslan, no se inventa el valor.", "Revise «cantidad» (mayor que 0) y «precio_unitario» (no vacío).", "alta"],
  ["productos_desconocidos", "Producto que no existe", "Se aíslan hasta confirmar el catálogo.", "Agregue el producto al catálogo o corrija el «producto_id».", "media"],
  ["monedas_no_cubiertas", "Moneda sin TRM (distinta de COP/USD)", "Se aíslan: no hay tasa para convertirla.", "Use solo COP o USD, o agregue la tasa de esa moneda.", "media"],
  ["sin_trm", "Ventas sin TRM en su fecha", "Se muestran sin valor en USD.", "Cargue la TRM de esas fechas (el archivo «trm» con «fecha» y «cop_por_usd»).", "media"],
  ["ventas_limpias", "Ventas usadas en las fichas", "Lo que queda después de limpiar.", "", "info"],
];
const ETIQ = { alta: "Revisar", media: "Atención", info: "" };

export default function Calidad({ calidad }) {
  const total = calidad.ventas_totales || 0;
  const usadas = calidad.ventas_limpias ?? 0;
  const pctUsado = total ? (usadas / total) * 100 : 100;
  const filas = FILAS.filter(([k]) => calidad[k] !== undefined);
  const conProblema = filas.filter(([k, , , , g]) => g !== "info" && calidad[k] > 0);
  const estado = pctUsado >= 98 ? "bien" : pctUsado >= 90 ? "regular" : "mal";
  const mensaje = { bien: "Los datos están en buen estado", regular: "Hay datos que conviene revisar", mal: "Muchos datos se están descartando" }[estado];

  const exportar = () =>
    descargarCSV(
      "calidad_de_datos.csv",
      filas.map(([k, titulo, accion, corregir]) => ({ chequeo: titulo, filas: calidad[k], porcentaje_de_ventas: total ? ((calidad[k] / total) * 100).toFixed(2) : "", que_se_hace: accion, como_corregirlo: corregir }))
    );

  return (
    <section>
      <div className="fila-titulo">
        <h2>Calidad de datos</h2>
        <button className="boton secundario" onClick={exportar}>Descargar CSV</button>
      </div>
      <p className="suave">Revisión automática antes de armar las fichas. Los datos nunca se inventan: lo dudoso se aparta.</p>

      <div className={`calidad-resumen q-${estado}`} role="status">
        <div>
          <b>{mensaje}</b>
          <span>{usadas.toLocaleString("es-CO")} de {total.toLocaleString("es-CO")} ventas se usaron ({pctUsado.toLocaleString("es-CO", { maximumFractionDigits: 1 })} %)</span>
        </div>
        <div className="medidor" aria-hidden="true"><span style={{ width: `${pctUsado}%` }} /></div>
      </div>

      {conProblema.length > 0 && (
        <div className="calidad-pendientes">
          <h3>Qué revisar primero</h3>
          <ol>
            {[...conProblema].sort((a, b) => (a[4] === "alta" ? 0 : 1) - (b[4] === "alta" ? 0 : 1) || calidad[b[0]] - calidad[a[0]]).slice(0, 4).map(([k, t, , corregir]) => (
              <li key={k}><b>{t}</b> ({calidad[k].toLocaleString("es-CO")}): {corregir}</li>
            ))}
          </ol>
        </div>
      )}

      <div className="tabla-scroll">
        <table>
          <thead>
            <tr><th>Chequeo</th><th className="num">Filas</th><th className="num">% de ventas</th><th>Qué se hace</th><th>Cómo corregirlo</th></tr>
          </thead>
          <tbody>
            {filas.map(([k, titulo, accion, corregir, gravedad]) => {
              const hay = gravedad !== "info" && calidad[k] > 0;
              return (
                <tr key={k} className={hay ? "con-problema" : ""}>
                  <td>{titulo} {hay && <span className={`etiqueta-q ${gravedad}`}>{ETIQ[gravedad]}</span>}</td>
                  <td className="num">{calidad[k].toLocaleString("es-CO")}</td>
                  <td className="num">{total && k !== "ventas_totales" ? ((calidad[k] / total) * 100).toLocaleString("es-CO", { maximumFractionDigits: 1 }) + " %" : ""}</td>
                  <td>{accion}</td>
                  <td>{hay ? corregir : ""}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

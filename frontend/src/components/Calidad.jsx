const FILAS = [
  ["ventas_totales", "Ventas leídas", "Filas de ventas antes de limpiar."],
  ["duplicados", "Duplicados", "Misma venta repetida: se elimina una de las copias."],
  ["ids_vacios", "Ventas sin ID de cliente", "No se pueden asignar a ninguna ficha: se descartan."],
  ["ids_sin_cliente", "ID que no existe en clientes", "Se descartan hasta confirmar el identificador único."],
  ["sin_trm", "Ventas sin TRM en su fecha", "Se muestran sin valor en USD."],
  ["ventas_limpias", "Ventas usadas en las fichas", "Lo que queda después de limpiar."],
];

export default function Calidad({ calidad }) {
  return (
    <section>
      <h2>Calidad de datos</h2>
      <p className="suave">Revisión automática antes de armar las fichas.</p>
      <div className="tabla-scroll">
        <table>
          <thead>
            <tr><th>Chequeo</th><th className="num">Filas</th><th>Qué se hace</th></tr>
          </thead>
          <tbody>
            {FILAS.map(([clave, titulo, accion]) => (
              <tr key={clave} className={clave !== "ventas_totales" && clave !== "ventas_limpias" && calidad[clave] > 0 ? "con-problema" : ""}>
                <td>{titulo}</td>
                <td className="num">{calidad[clave]}</td>
                <td>{accion}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

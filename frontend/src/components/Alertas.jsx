import { useMemo } from "react";
import { cop, fecha, descargarCSV } from "../utils.js";

export default function Alertas({ datos, verFicha, puedeExportar = true }) {
  const alertas = useMemo(
    () => datos.clientes.filter((f) => f.alerta).sort((a, b) => b.dias_retraso - a.dias_retraso),
    [datos]
  );

  const exportar = () =>
    descargarCSV(
      `alertas_${datos.generado}.csv`,
      alertas.map((f) => ({
        id: f.id,
        cliente: f.nombre,
        segmento: f.segmento,
        ultima_compra: f.ultima_compra,
        dias_sin_compra: f.dias_sin_compra,
        ciclo_habitual_dias: Math.round(f.ciclo_dias),
        dias_de_retraso: f.dias_retraso,
        total_comprado_cop: f.total_cop,
      }))
    );

  return (
    <section>
      <div className="fila-titulo">
        <h2>Clientes con el ciclo de compra vencido</h2>
        {puedeExportar && <button className="boton" onClick={exportar} disabled={!alertas.length}>
          Descargar CSV
        </button>}
      </div>
      <p className="suave">Ordenados por días de retraso: arriba están los que llevan más tiempo sin comprar frente a lo habitual.</p>
      {alertas.length === 0 ? (
        <p className="vacio">Ningún cliente superó su ciclo. Cuando haya alertas aparecerán aquí.</p>
      ) : (
        <div className="tabla-scroll">
          <table>
            <thead>
              <tr>
                <th>Cliente</th><th>Segmento</th><th>Última compra</th>
                <th className="num">Días sin comprar</th><th className="num">Ciclo habitual</th><th className="num">Retraso</th>
                <th className="num">Total comprado</th>
              </tr>
            </thead>
            <tbody>
              {alertas.map((f) => (
                <tr key={f.id}>
                  <td><button className="enlace" onClick={() => verFicha(f.id)}>{f.nombre}</button></td>
                  <td><span className={`insignia seg-${f.segmento}`}>{f.segmento}</span></td>
                  <td>{fecha(f.ultima_compra)}</td>
                  <td className="num">{f.dias_sin_compra}</td>
                  <td className="num">{Math.round(f.ciclo_dias)} días</td>
                  <td className="num retraso-celda">{f.dias_retraso} días</td>
                  <td className="num">{cop(f.total_cop)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

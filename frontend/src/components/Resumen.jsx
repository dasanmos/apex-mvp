import { SEGMENTOS } from "../utils.js";

export default function Resumen({ datos, irAAlertas }) {
  const { resumen, parametros } = datos;
  const total = resumen.clientes || 1;

  return (
    <section>
      <h2 className="titular">
        {resumen.alertas} de {resumen.clientes} clientes ya superaron su ciclo habitual de compra
      </h2>
      <p>
        Son los clientes que conviene contactar primero.{" "}
        <button className="enlace" onClick={irAAlertas}>
          Ver la lista de alertas
        </button>
      </p>

      <h3>Clientes por segmento</h3>
      <div className="barra" role="img" aria-label={SEGMENTOS.map((s) => `${s}: ${resumen.por_segmento[s]}`).join(", ")}>
        {SEGMENTOS.map((s) => (
          <span key={s} className={`tramo seg-${s}`} style={{ flexGrow: resumen.por_segmento[s] }} title={s} />
        ))}
      </div>
      <ul className="leyenda">
        {SEGMENTOS.map((s) => (
          <li key={s}>
            <span className={`punto seg-${s}`} /> {s}: <strong>{resumen.por_segmento[s]}</strong> (
            {Math.round((resumen.por_segmento[s] / total) * 100)} %)
          </li>
        ))}
        <li>
          Base instalada: <strong>{resumen.base_instalada}</strong> clientes
        </li>
      </ul>

      <h3>Cómo se calcula</h3>
      <ul className="reglas">
        <li>
          <strong>Ciclo habitual:</strong> mediana de días entre las compras de cada cliente.
        </li>
        <li>
          <strong>Ciclo vencido:</strong> los días sin comprar superan el ciclo habitual × {parametros.factor_ciclo}.
        </li>
        <li>
          <strong>Frío:</strong> más de {parametros.umbral_frio_dias} días sin comprar.
        </li>
        <li>
          <strong>Frecuente:</strong> {parametros.min_compras_frecuente} o más compras en los últimos 12 meses.
        </li>
      </ul>
      <p className="nota">Estos umbrales son supuestos del equipo. Falta validarlos con la empresa.</p>
    </section>
  );
}

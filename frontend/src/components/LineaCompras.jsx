import { fecha } from "../utils.js";

// Línea de tiempo de un cliente: cada compra es un punto, el círculo hueco marca cuándo
// tocaba la siguiente (última compra + ciclo habitual) y el tramo ámbar es el retraso.
export default function LineaCompras({ ficha, hoy }) {
  const W = 640, H = 96, PAD = 28, PAD_R = 56, Y = 50;
  const compras = ficha.compras.map((c) => Date.parse(c.fecha));
  const tHoy = Date.parse(hoy);
  const tUltima = Date.parse(ficha.ultima_compra);
  const dia = 86400000;
  const tEsperada = ficha.ciclo_dias != null ? tUltima + ficha.ciclo_dias * dia : null;

  const tMin = Math.min(...compras);
  const tMax = Math.max(tHoy, tEsperada ?? 0);
  const x = (t) => PAD + ((t - tMin) / Math.max(tMax - tMin, dia)) * (W - PAD - PAD_R);

  return (
    <figure className="linea">
      <svg viewBox={`0 0 ${W} ${H}`} role="img"
        aria-label={`Compras de ${ficha.nombre}. Última compra ${fecha(ficha.ultima_compra)}, ${ficha.dias_sin_compra} días atrás.`}>
        <line x1={PAD} x2={W - PAD_R} y1={Y} y2={Y} className="eje" />
        {tEsperada && ficha.alerta && (
          <>
            <line x1={x(tEsperada)} x2={x(tHoy)} y1={Y} y2={Y} className="retraso" />
            <text x={x(tHoy)} y={Y + 26} textAnchor="end" className="texto-retraso">
              {ficha.dias_retraso} días de retraso
            </text>
          </>
        )}
        {tEsperada && (
          <>
            <line x1={x(tUltima)} x2={x(tEsperada)} y1={Y} y2={Y} className="esperado" />
            <circle cx={x(tEsperada)} cy={Y} r="7" className="hueco" />
            <text x={x(tEsperada) + 8} y={Y - 16} textAnchor="end" className="texto">Tocaba comprar</text>
          </>
        )}
        {compras.map((t, i) => (
          <circle key={i} cx={x(t)} cy={Y} r="5" className="compra" />
        ))}
        <line x1={x(tHoy)} x2={x(tHoy)} y1={Y - 22} y2={Y + 14} className="hoy" />
        <text x={x(tHoy)} y={Y - 30} textAnchor="middle" className="texto">Hoy</text>
        <text x={PAD} y={H - 6} className="texto suave">{fecha(ficha.compras[0].fecha)}</text>
      </svg>
      <figcaption className="suave">Cada punto es una compra. El círculo hueco marca cuándo tocaba la siguiente.</figcaption>
    </figure>
  );
}

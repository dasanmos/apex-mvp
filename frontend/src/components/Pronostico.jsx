import { useMemo } from "react";
import { pronosticar } from "../pronostico.js";

const corto = (m) => new Date(`${m}-15T00:00:00`).toLocaleDateString("es-CO", { month: "short" }).replace(".", "");
const M = (n) => `$ ${(n / 1e6).toLocaleString("es-CO", { maximumFractionDigits: 0 })} M`;

// Ventas reales (barras sólidas) y pronóstico de los próximos 3 meses (barras claras con rango).
export default function Pronostico({ mensual, generado }) {
  const p = useMemo(() => pronosticar(mensual, generado), [mensual, generado]);
  if (!p) return <p className="suave">Se necesitan al menos 4 meses de ventas para proyectar.</p>;

  const reales = p.base.slice(-9);
  const W = 640, H = 230, ml = 8, mr = 8, mt = 16, mb = 30;
  const n = reales.length + p.puntos.length;
  const max = Math.max(...reales.map((m) => m.ingreso_cop), ...p.puntos.map((x) => x.max), 1);
  const bw = (W - ml - mr) / n;
  const alto = (v) => ((H - mt - mb) * v) / max;
  const y = (v) => H - mb - alto(v);
  const sube = p.pendiente >= 0;
  const resumen = `Pronóstico próximos 3 meses: ${p.puntos.map((x) => `${corto(x.mes)} ${M(x.valor)}`).join(", ")}.`;

  return (
    <div className="pronostico">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={resumen} className="pron-svg">
        {reales.map((m, i) => (
          <g key={m.mes}>
            <rect className="pron-real" x={ml + i * bw + bw * 0.18} y={y(m.ingreso_cop)} width={bw * 0.64} height={alto(m.ingreso_cop)} rx="4" style={{ "--d": `${i * 40}ms` }} />
            <text x={ml + i * bw + bw / 2} y={H - 10} textAnchor="middle" className="pron-eje">{corto(m.mes)}</text>
          </g>
        ))}
        {p.puntos.map((x, k) => {
          const i = reales.length + k;
          const cx = ml + i * bw + bw / 2;
          return (
            <g key={x.mes}>
              <rect className="pron-fut" x={ml + i * bw + bw * 0.18} y={y(x.valor)} width={bw * 0.64} height={alto(x.valor)} rx="4" style={{ "--d": `${(i + 1) * 60}ms` }} />
              <line className="pron-rango" x1={cx} x2={cx} y1={y(x.max)} y2={y(x.min)} />
              <line className="pron-rango" x1={cx - 6} x2={cx + 6} y1={y(x.max)} y2={y(x.max)} />
              <line className="pron-rango" x1={cx - 6} x2={cx + 6} y1={y(x.min)} y2={y(x.min)} />
              <text x={cx} y={y(x.max) - 5} textAnchor="middle" className="pron-valor">{M(x.valor)}</text>
              <text x={cx} y={H - 10} textAnchor="middle" className="pron-eje pron-eje-fut">{corto(x.mes)}</text>
            </g>
          );
        })}
      </svg>
      <ul className="pron-leyenda">
        <li><i className="pron-real-i" /> Ventas reales</li>
        <li><i className="pron-fut-i" /> Pronóstico (rango ± error típico)</li>
      </ul>
      <p className="kpi-sub">
        Próximos 3 meses: <strong>{M(p.total)}</strong>. La tendencia {sube ? "sube" : "baja"} unos <strong>{Math.abs(p.variacionMensualPct).toLocaleString("es-CO", { maximumFractionDigits: 1 })} % por mes</strong>
        {p.parcial ? "; el último mes del corte está incompleto y no se usó para ajustar." : "."} Es una proyección lineal de apoyo, pendiente de validar con la empresa.
      </p>
    </div>
  );
}

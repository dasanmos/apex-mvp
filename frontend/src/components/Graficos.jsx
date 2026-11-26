import { useEffect, useState } from "react";
import useMovil from "../useMovil.js";

const sinMovimiento = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

// Número que sube desde 0 hasta su valor (se omite con «reducir movimiento»).
export function Num({ valor, decimales = 0, prefijo = "", sufijo = "" }) {
  const [n, setN] = useState(sinMovimiento() ? valor : 0);
  useEffect(() => {
    if (valor == null) return;
    if (sinMovimiento()) return setN(valor);
    let id;
    const t0 = performance.now();
    const paso = (t) => {
      const k = Math.min(1, (t - t0) / 1000);
      setN(valor * (1 - Math.pow(1 - k, 3)));
      if (k < 1) id = requestAnimationFrame(paso);
    };
    id = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(id);
  }, [valor]);
  if (valor == null) return "n/d";
  return `${prefijo}${n.toLocaleString("es-CO", { minimumFractionDigits: decimales, maximumFractionDigits: decimales })}${sufijo}`;
}

export const millones = (n) => `$ ${Math.round(n / 1e6).toLocaleString("es-CO")} M`;
const mesCorto = (m) => new Date(`${m}-15T00:00:00`).toLocaleDateString("es-CO", { month: "short" }).replace(".", "");

// ---------- Anillo de distribución ----------
export function Anillo({ segmentos, centro, etiquetaCentro }) {
  const R = 68;
  const C = 2 * Math.PI * R;
  const total = segmentos.reduce((s, x) => s + x.valor, 0) || 1;
  let acumulado = 0;
  return (
    <svg className="anillo" viewBox="0 0 180 180" role="img" aria-label={segmentos.map((s) => `${s.nombre}: ${s.valor}`).join(", ")}>
      <circle className="anillo-fondo" cx="90" cy="90" r={R} />
      {segmentos.map((s, i) => {
        const largo = (s.valor / total) * C;
        const inicio = acumulado;
        acumulado += largo;
        return (
          <circle
            key={s.nombre}
            className={`arco ${s.clase}`}
            cx="90"
            cy="90"
            r={R}
            strokeDasharray={`${Math.max(largo - 3, 0)} ${C}`}
            strokeDashoffset={-inicio}
            style={{ "--C": C, "--largo": Math.max(largo - 3, 0), animationDelay: `${i * 150}ms` }}
            transform="rotate(-90 90 90)"
          >
            <title>{`${s.nombre}: ${s.valor}`}</title>
          </circle>
        );
      })}
      <text x="90" y="88" className="anillo-valor" textAnchor="middle">
        {centro}
      </text>
      <text x="90" y="108" className="anillo-texto" textAnchor="middle">
        {etiquetaCentro}
      </text>
    </svg>
  );
}

// ---------- Tendencias: barras de ventas (COP) + línea de compras (n) ----------
export function Tendencias({ datos }) {
  const [sel, setSel] = useState(datos.length - 1);
  const movil = useMovil();
  const W = movil ? 360 : 640;
  const H = movil ? 260 : 280;
  const m = { i: movil ? 40 : 52, d: 10, s: 18, b: 30 };
  const iw = W - m.i - m.d;
  const ih = H - m.s - m.b;
  const maxV = Math.max(...datos.map((d) => d.ingreso_cop), 1);
  const maxC = Math.max(...datos.map((d) => d.compras), 1);
  const paso = iw / datos.length;
  const ancho = Math.min(26, paso * 0.5);
  const x = (i) => m.i + paso * i + paso / 2;
  const yV = (v) => m.s + ih - (v / maxV) * ih;
  const yC = (v) => m.s + ih - (v / maxC) * ih * 0.92;
  const linea = datos.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${yC(d.compras).toFixed(1)}`).join(" ");
  const d = datos[sel];
  const tx = Math.min(Math.max(x(sel) - 70, m.i), W - m.d - 140);
  return (
    <figure className="grafico">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Ventas en pesos por mes (barras) y número de compras por mes (línea) de los últimos 12 meses">
        <defs>
          <linearGradient id="gBarra" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--naranja)" />
            <stop offset="100%" stopColor="var(--rosa)" />
          </linearGradient>
        </defs>
        {[0, 0.25, 0.5, 0.75, 1].map((t) => (
          <g key={t}>
            <line className="rejilla" x1={m.i} x2={W - m.d} y1={m.s + ih * (1 - t)} y2={m.s + ih * (1 - t)} />
            <text className="eje-texto" x={m.i - 8} y={m.s + ih * (1 - t) + 4} textAnchor="end">
              {Math.round((maxV * t) / 1e6)}
            </text>
          </g>
        ))}
        <text className="eje-texto" x={m.i - 8} y={10} textAnchor="end">
          M$
        </text>
        {datos.map((p, i) => (
          <g key={p.mes} onMouseEnter={() => setSel(i)} onFocus={() => setSel(i)} onClick={() => setSel(i)} tabIndex={0} className={i === sel ? "col activa" : "col"}>
            <rect className="zona" x={m.i + paso * i} y={m.s} width={paso} height={ih} />
            <rect className="barra-v" x={x(i) - ancho / 2} y={yV(p.ingreso_cop)} width={ancho} height={Math.max(m.s + ih - yV(p.ingreso_cop), 1)} rx="6" style={{ animationDelay: `${i * 45}ms` }} />
            <text className="eje-texto" x={x(i)} y={H - 10} textAnchor="middle">
              {mesCorto(p.mes)}
            </text>
          </g>
        ))}
        <path className="linea-c" d={linea} pathLength="1" />
        {datos.map((p, i) => (
          <circle key={p.mes} className={i === sel ? "punto-c activo" : "punto-c"} cx={x(i)} cy={yC(p.compras)} r={i === sel ? 6 : 3.5} style={{ animationDelay: `${600 + i * 40}ms` }} />
        ))}
        <g className="tip" transform={`translate(${tx} ${m.s - 4})`}>
          <rect width="140" height="52" rx="10" />
          <text x="10" y="18" className="tip-t">
            {mesCorto(d.mes)} {d.mes.slice(0, 4)}
          </text>
          <text x="10" y="33">{`Ventas ${millones(d.ingreso_cop)}`}</text>
          <text x="10" y="46">{`${d.compras} compras · ${d.clientes} clientes`}</text>
        </g>
      </svg>
      <figcaption className="leyenda-graf">
        <span><i className="cuadro v" /> Ventas por mes (millones de pesos)</span>
        <span><i className="cuadro c" /> Número de compras</span>
      </figcaption>
    </figure>
  );
}

// ---------- Área / sparkline ----------
export function Area({ serie, compacto = false, id }) {
  if (!serie?.length) return null;
  const W = compacto ? 220 : 420;
  const H = compacto ? 54 : 230;
  const m = compacto ? { i: 2, d: 2, s: 4, b: 4 } : { i: 48, d: 12, s: 14, b: 26 };
  const vs = serie.map((p) => p.valor);
  const min = Math.min(...vs);
  const max = Math.max(...vs);
  const pad = (max - min) * 0.15 || 1;
  const lo = min - pad;
  const hi = max + pad;
  const iw = W - m.i - m.d;
  const ih = H - m.s - m.b;
  const x = (i) => m.i + (iw * i) / Math.max(serie.length - 1, 1);
  const y = (v) => m.s + ih - ((v - lo) / (hi - lo)) * ih;
  const pts = serie.map((p, i) => `${x(i).toFixed(1)} ${y(p.valor).toFixed(1)}`);
  const linea = `M${pts.join(" L")}`;
  const area = `${linea} L${x(serie.length - 1)} ${m.s + ih} L${x(0)} ${m.s + ih} Z`;
  const ult = serie[serie.length - 1];
  const gid = `gArea-${id}`;
  return (
    <svg className={compacto ? "area compacta" : "area"} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Serie de ${serie.length} puntos, último valor ${ult.valor.toLocaleString("es-CO")}`}>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--naranja)" stopOpacity="0.45" />
          <stop offset="100%" stopColor="var(--naranja)" stopOpacity="0" />
        </linearGradient>
      </defs>
      {!compacto &&
        [0, 0.5, 1].map((t) => (
          <g key={t}>
            <line className="rejilla" x1={m.i} x2={W - m.d} y1={m.s + ih * (1 - t)} y2={m.s + ih * (1 - t)} />
            <text className="eje-texto" x={m.i - 8} y={m.s + ih * (1 - t) + 4} textAnchor="end">
              {Math.round(lo + (hi - lo) * t).toLocaleString("es-CO")}
            </text>
          </g>
        ))}
      <path className="area-relleno" d={area} fill={`url(#${gid})`} />
      <path className="area-linea" d={linea} pathLength="1" />
      <circle className="area-punto" cx={x(serie.length - 1)} cy={y(ult.valor)} r={compacto ? 3.5 : 5} />
      {!compacto && (
        <>
          <text className="eje-texto" x={m.i} y={H - 8}>{new Date(`${serie[0].fecha}T00:00:00`).toLocaleDateString("es-CO", { day: "numeric", month: "short" })}</text>
          <text className="eje-texto" x={W - m.d} y={H - 8} textAnchor="end">{new Date(`${ult.fecha}T00:00:00`).toLocaleDateString("es-CO", { day: "numeric", month: "short" })}</text>
        </>
      )}
    </svg>
  );
}

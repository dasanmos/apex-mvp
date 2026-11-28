import { useState } from "react";
import { Anillo, Area, Num, Tendencias, millones } from "./Graficos.jsx";
import Pronostico from "./Pronostico.jsx";
import { cop, fecha, SEGMENTOS } from "../utils.js";

const pct = (n) => `${n > 0 ? "+" : ""}${n.toLocaleString("es-CO", { maximumFractionDigits: 1 })} %`;
const mesLargo = (m) => new Date(`${m}-15T00:00:00`).toLocaleDateString("es-CO", { month: "long", year: "numeric" });

function Variacion({ valor, invertir = false }) {
  if (valor == null) return null;
  const bueno = invertir ? valor <= 0 : valor >= 0;
  return (
    <span className={`variacion ${bueno ? "sube" : "baja"}`}>
      <svg viewBox="0 0 12 12" aria-hidden="true">
        <path d={valor >= 0 ? "M6 2 L10 8 L2 8 Z" : "M6 10 L10 4 L2 4 Z"} />
      </svg>
      {pct(valor)}
    </span>
  );
}

const FILTROS = [
  ["30", "30 días"],
  ["90", "90 días"],
  ["vencidos", "Vencidos"],
];

export default function Panel({ datos, irAAlertas, verFicha }) {
  const [filtro, setFiltro] = useState("30");
  const { panel, resumen } = datos;

  if (!panel) {
    return (
      <section className="vacio tarjeta">
        <h2>El panel necesita archivos CSV o Excel</h2>
        <p>Este JSON no trae series por mes. Cargue clientes, ventas, productos, TRM y base instalada para ver el panel completo.</p>
      </section>
    );
  }

  const { kpis, mensual, trm, vencimientos } = panel;
  const maxMes = Math.max(...mensual.map((m) => m.ingreso_cop), 1);
  const conAlerta = datos.clientes.filter((c) => c.alerta).sort((a, b) => b.dias_retraso - a.dias_retraso);
  const pctCiclo = kpis.con_ciclo ? Math.round((resumen.alertas / kpis.con_ciclo) * 100) : 0;
  const mejor = [...mensual].sort((a, b) => b.ingreso_cop - a.ingreso_cop)[0];

  const lista = vencimientos.filter((v) => (filtro === "vencidos" ? v.dias < 0 && v.dias >= -30 : filtro === "30" ? v.dias >= 0 && v.dias <= 30 : v.dias >= 0 && v.dias <= 90));
  const maxProd = Math.max(...panel.top_productos.map((p) => p.ingreso_cop), 1);
  const maxCli = Math.max(...panel.top_clientes.map((c) => c.total_cop), 1);

  const etiquetaDias = (d) => (d < 0 ? `Venció hace ${-d} d` : d === 0 ? "Vence hoy" : `Vence en ${d} d`);
  const tono = (d) => (d < 0 ? "rosa" : d <= 15 ? "naranja" : d <= 45 ? "amarillo" : "verde");

  return (
    <div className="panel">
      <p className="analisis tarjeta" style={{ "--i": 0 }}>
        <span className="etiqueta">Análisis de los últimos datos</span>
        Con corte al {fecha(datos.generado)}, <strong>{resumen.alertas} de {resumen.clientes} clientes</strong> ya superaron su ciclo habitual de compra.
        {" "}El mejor mes fue <strong>{mesLargo(mejor.mes)}</strong> ({millones(mejor.ingreso_cop)}).
        {kpis.trm_actual && (
          <> La TRM está en <strong>{cop(kpis.trm_actual)}</strong>{kpis.trm_var_30d_pct != null && <> ({pct(kpis.trm_var_30d_pct)} en 30 días)</>}.</>
        )}
        {" "}<strong>{kpis.vencen_30} servicios</strong> vencen en los próximos 30 días{kpis.vencidos_recientes > 0 && <> y <strong>{kpis.vencidos_recientes}</strong> vencieron en el último mes</>}.
      </p>

      <div className="kpis">
        <article className="kpi heroe tarjeta" style={{ "--i": 1 }}>
          <h3>Compras</h3>
          <p className="kpi-valor"><Num valor={kpis.compras_12m} /></p>
          <p className="kpi-sub">últimos 12 meses · {mensual[mensual.length - 1].compras} en el mes del corte</p>
          <div className="progreso"><span style={{ "--w": `${(mensual[mensual.length - 1].compras / Math.max(...mensual.map((m) => m.compras), 1)) * 100}%` }} /></div>
        </article>

        <article className="kpi tarjeta" style={{ "--i": 2 }}>
          <h3>Ventas</h3>
          <p className="kpi-valor"><Num valor={Math.round(kpis.ingreso_12m / 1e6)} prefijo="$ " sufijo=" M" /></p>
          <p className="kpi-sub"><Variacion valor={kpis.var_ingreso_pct} /> vs. mes anterior</p>
          <div className="progreso"><span style={{ "--w": `${(kpis.ingreso_mes / maxMes) * 100}%` }} /></div>
        </article>

        <article className="kpi tarjeta" style={{ "--i": 3 }}>
          <h3>TRM</h3>
          <p className="kpi-valor"><Num valor={kpis.trm_actual} decimales={2} prefijo="$ " /></p>
          <p className="kpi-sub"><Variacion valor={kpis.trm_var_30d_pct} invertir /> en 30 días</p>
          <Area serie={trm.slice(-30)} compacto id="kpi" />
        </article>

        <article className="kpi tarjeta" style={{ "--i": 4 }}>
          <h3>Recurrencias</h3>
          <p className="kpi-valor"><Num valor={pctCiclo} sufijo=" %" /></p>
          <p className="kpi-sub">{resumen.alertas} de {kpis.con_ciclo} con el ciclo vencido</p>
          <div className="progreso alerta"><span style={{ "--w": `${pctCiclo}%` }} /></div>
        </article>

        <article className="kpi tarjeta" style={{ "--i": 5 }}>
          <h3>Tipos de cliente</h3>
          <p className="kpi-valor"><Num valor={resumen.clientes} /></p>
          <div className="barra-seg" role="img" aria-label={SEGMENTOS.map((s) => `${s}: ${resumen.por_segmento[s]}`).join(", ")}>
            {SEGMENTOS.map((s) => (
              <span key={s} className={`tramo seg-${s}`} style={{ flexGrow: resumen.por_segmento[s] }} title={`${s}: ${resumen.por_segmento[s]}`} />
            ))}
          </div>
          <p className="kpi-sub">{SEGMENTOS.map((s) => `${resumen.por_segmento[s]} ${s.toLowerCase()}`).join(" · ")}</p>
        </article>
      </div>

      <div className="fila dist">
        <section className="tarjeta oscura" style={{ "--i": 6 }}>
          <h3>Distribución de clientes</h3>
          <p className="kpi-sub">Por tipo, con el ciclo de compra</p>
          <div className="anillo-caja">
            <Anillo
              segmentos={SEGMENTOS.map((s) => ({ nombre: s, valor: resumen.por_segmento[s], clase: `seg-${s}` }))}
              centro={`${pctCiclo}%`}
              etiquetaCentro="ciclo vencido"
            />
            <ul className="leyenda-anillo">
              {SEGMENTOS.map((s) => (
                <li key={s}>
                  <span className={`punto seg-${s}`} />
                  {s}
                  <strong><Num valor={resumen.por_segmento[s]} /></strong>
                  <small>{Math.round((resumen.por_segmento[s] / resumen.clientes) * 100)} %</small>
                </li>
              ))}
              <li className="base">
                <span className="punto base-i" />
                Con base instalada
                <strong><Num valor={resumen.base_instalada} /></strong>
                <small>{Math.round((resumen.base_instalada / resumen.clientes) * 100)} %</small>
              </li>
            </ul>
          </div>
          <div className="alertas-seg">
            <h4>Ciclo vencido por tipo de cliente</h4>
            {SEGMENTOS.map((s) => {
              const total = resumen.por_segmento[s] || 0;
              const n = datos.clientes.filter((c) => c.segmento === s && c.alerta).length;
              return (
                <div key={s} className="fila-seg">
                  <span>{s}</span>
                  <b><Num valor={n} /> <small>de {total}</small></b>
                  <div className="progreso fina"><span style={{ "--w": `${total ? (n / total) * 100 : 0}%` }} /></div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="tarjeta" style={{ "--i": 7 }}>
          <h3>Tendencias de compras y ventas</h3>
          <p className="kpi-sub">Últimos 12 meses · toque una barra para ver el detalle</p>
          <Tendencias datos={mensual} />
        </section>
      </div>

      <section className="tarjeta" style={{ "--i": 7 }}>
        <h3>Pronóstico de ventas</h3>
        <p className="kpi-sub">Qué podría vender el negocio en los próximos 3 meses si sigue la tendencia</p>
        <Pronostico mensual={mensual} generado={datos.generado} />
      </section>

      <div className="fila dos">
        <section className="tarjeta" style={{ "--i": 8 }}>
          <div className="fila-titulo">
            <h3>Alertas y oportunidades</h3>
            <button className="enlace" onClick={irAAlertas}>Ver las {conAlerta.length}</button>
          </div>
          <p className="kpi-sub">Clientes con más días de retraso sobre su ciclo habitual</p>
          <ul className="lista-panel">
            {conAlerta.slice(0, 7).map((c, i) => (
              <li key={c.id} style={{ "--k": i }}>
                <button onClick={() => verFicha(c.id)}>
                  <span className="avatar">{c.nombre.slice(-3)}</span>
                  <span className="quien">
                    <strong>{c.nombre}</strong>
                    <small>{c.segmento} · última compra {fecha(c.ultima_compra)}</small>
                  </span>
                  <span className="chip rosa">+{c.dias_retraso} d</span>
                </button>
              </li>
            ))}
            {!conAlerta.length && <li className="vacio">Ningún cliente con el ciclo vencido.</li>}
          </ul>
        </section>

        <section className="tarjeta" style={{ "--i": 9 }}>
          <h3>Servicios y licencias por vencer</h3>
          <p className="kpi-sub">Para hablarle al cliente antes de que se le venza</p>
          <div className="pildoras" role="group" aria-label="Filtrar vencimientos">
            {FILTROS.map(([k, t]) => (
              <button key={k} className={filtro === k ? "activa" : ""} aria-pressed={filtro === k} onClick={() => setFiltro(k)}>
                {t}
                <b>{k === "vencidos" ? kpis.vencidos_recientes : vencimientos.filter((v) => (k === "30" ? v.dias >= 0 && v.dias <= 30 : v.dias >= 0 && v.dias <= 90)).length}</b>
              </button>
            ))}
          </div>
          <ul className="lista-panel" key={filtro}>
            {lista.slice(0, 7).map((v, i) => (
              <li key={`${v.cliente_id}-${v.producto}-${v.fecha_fin}`} style={{ "--k": i }}>
                <button onClick={() => verFicha(v.cliente_id)}>
                  <span className={`avatar ${tono(v.dias)}`}>{v.dias < 0 ? "!" : v.dias}</span>
                  <span className="quien">
                    <strong>{v.nombre}</strong>
                    <small>{v.producto} · {v.unidades} u. · {fecha(v.fecha_fin)}</small>
                  </span>
                  <span className={`chip ${tono(v.dias)}`}>{etiquetaDias(v.dias)}</span>
                </button>
              </li>
            ))}
            {!lista.length && <li className="vacio">Nada en este rango.</li>}
          </ul>
        </section>
      </div>

      <div className="fila tres">
        <section className="tarjeta" style={{ "--i": 10 }}>
          <h3>TRM · últimos 90 días</h3>
          <p className="kpi-sub">Pesos por dólar</p>
          <Area serie={trm} id="trm" />
        </section>

        <section className="tarjeta" style={{ "--i": 11 }}>
          <h3>Productos que más venden</h3>
          <p className="kpi-sub">Últimos 12 meses</p>
          <ul className="ranking">
            {panel.top_productos.map((p, i) => (
              <li key={p.producto} style={{ "--k": i }}>
                <span>{p.producto}</span>
                <strong>{millones(p.ingreso_cop)}</strong>
                <div className="progreso fina"><span style={{ "--w": `${(p.ingreso_cop / maxProd) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
        </section>

        <section className="tarjeta" style={{ "--i": 12 }}>
          <h3>Clientes que más compran</h3>
          <p className="kpi-sub">Total histórico</p>
          <ul className="ranking">
            {panel.top_clientes.map((c, i) => (
              <li key={c.id} style={{ "--k": i }}>
                <button className="enlace" onClick={() => verFicha(c.id)}>{c.nombre}</button>
                <strong>{millones(c.total_cop)}</strong>
                <div className="progreso fina"><span style={{ "--w": `${(c.total_cop / maxCli) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

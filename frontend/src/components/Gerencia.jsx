import { cop, fecha } from "../utils.js";
import { ETIQUETA_NIVEL } from "../prioridad.js";

const M = (n) => (n == null ? "n/d" : `$ ${(n / 1e6).toLocaleString("es-CO", { maximumFractionDigits: 0 })} M`);

// Informe de una sola hoja para la Gerencia Financiera. «Imprimir» abre el cuadro del navegador: se elige «Guardar como PDF».
export default function Gerencia({ datos, verFicha, contactar }) {
  const { resumen, panel } = datos;
  const k = panel?.kpis;
  const top = [...datos.clientes].sort((a, b) => b.prioridad - a.prioridad).slice(0, 8);
  const venc = (panel?.vencimientos ?? []).filter((v) => v.dias >= 0 && v.dias <= 30).sort((a, b) => a.dias - b.dias).slice(0, 6);
  const segs = Object.entries(resumen.por_segmento);
  const totalSeg = segs.reduce((s, [, n]) => s + n, 0) || 1;
  const pctCiclo = resumen.clientes ? Math.round((resumen.alertas / resumen.clientes) * 100) : 0;

  return (
    <section className="informe-vista">
      <div className="fila-titulo sin-imprimir">
        <h2>Resumen para Gerencia</h2>
        <button className="boton" onClick={() => window.print()}>Imprimir o guardar PDF</button>
      </div>
      <p className="suave sin-imprimir">Una hoja con lo esencial del corte. En el cuadro de impresión elige «Guardar como PDF», tamaño Carta.</p>

      <article className="informe" aria-label="Informe de una hoja para Gerencia">
        <header className="informe-cab">
          <div>
            <p className="informe-marca">Estud-<b>IA</b> · Reto 4 · Equipo Apex</p>
            <h3>Ficha 360° · Resumen para Gerencia</h3>
            <p className="suave">Green Services and Solutions SAS · Corte al {fecha(datos.generado)}</p>
          </div>
          <p className="informe-nota">Datos procesados en el navegador. Cifras de prueba si se cargó el ejemplo.</p>
        </header>

        <div className="informe-kpis">
          <div><span>Clientes</span><b>{resumen.clientes.toLocaleString("es-CO")}</b></div>
          <div className="resalta"><span>Ciclo de compra vencido</span><b>{resumen.alertas.toLocaleString("es-CO")}</b><small>{pctCiclo} % de los clientes</small></div>
          <div><span>Prioridad alta</span><b>{(resumen.prioridad_alta ?? 0).toLocaleString("es-CO")}</b><small>puntaje 70 o más</small></div>
          <div><span>Vencen en 30 días</span><b>{k ? k.vencen_30 : "n/d"}</b><small>{k ? `${k.vencidos_recientes} ya vencidos` : ""}</small></div>
          <div><span>Ventas 12 meses</span><b>{k ? M(k.ingreso_12m) : "n/d"}</b><small>{k?.var_ingreso_pct != null ? `${k.var_ingreso_pct > 0 ? "+" : ""}${k.var_ingreso_pct.toFixed(1)} % vs. mes anterior` : ""}</small></div>
          <div><span>TRM</span><b>{k?.trm_actual ? cop(k.trm_actual) : "n/d"}</b><small>{k?.trm_var_30d_pct != null ? `${k.trm_var_30d_pct > 0 ? "+" : ""}${k.trm_var_30d_pct.toFixed(1)} % en 30 días` : ""}</small></div>
        </div>

        <div className="informe-seg" role="img" aria-label={segs.map(([s, n]) => `${s}: ${n}`).join(", ")}>
          <p>Tipos de cliente</p>
          <div className="barra-seg">
            {segs.map(([s, n]) => (
              <span key={s} className={`seg-${s}`} style={{ flexGrow: n }} title={`${s}: ${n}`} />
            ))}
          </div>
          <ul>
            {segs.map(([s, n]) => (
              <li key={s}><i className={`punto seg-${s}`} />{s} <b>{n.toLocaleString("es-CO")}</b> <small>({Math.round((n / totalSeg) * 100)} %)</small></li>
            ))}
            <li><i className="punto base" />Con base instalada <b>{resumen.base_instalada.toLocaleString("es-CO")}</b></li>
          </ul>
        </div>

        <h4>A quién contactar primero</h4>
        <table className="informe-tabla">
          <thead><tr><th>Cliente</th><th>Tipo</th><th>Por qué</th><th className="num">Puntaje</th><th className="sin-imprimir" /></tr></thead>
          <tbody>
            {top.map((c) => (
              <tr key={c.id}>
                <td><button className="enlace" onClick={() => verFicha?.(c.id)}>{c.nombre}</button></td>
                <td>{c.segmento}</td>
                <td>{c.motivos.slice(0, 2).join(" · ") || "Seguimiento"}</td>
                <td className="num"><span className={`prio ${c.nivel}`}>{c.prioridad}</span></td>
                <td className="sin-imprimir"><button className="boton secundario mini" onClick={() => contactar?.(c)}>Contactar</button></td>
              </tr>
            ))}
          </tbody>
        </table>

        <h4>Servicios y licencias que vencen en 30 días</h4>
        {venc.length ? (
          <table className="informe-tabla">
            <thead><tr><th>Cliente</th><th>Servicio</th><th>Fecha de fin</th><th className="num">Días</th></tr></thead>
            <tbody>
              {venc.map((v, i) => (
                <tr key={i}><td>{v.nombre}</td><td>{v.producto}</td><td>{fecha(v.fecha_fin)}</td><td className="num">{v.dias}</td></tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="suave">No hay vencimientos en los próximos 30 días{panel ? "." : " (carga la base instalada para verlos)."}</p>
        )}

        <footer className="informe-pie">
          Puntaje de prioridad (0–100) = retraso frente al ciclo de compra + valor del cliente + vencimiento cercano + tipo de cliente. Los umbrales son supuestos del equipo, pendientes de validar con Green Services.
        </footer>
      </article>
    </section>
  );
}

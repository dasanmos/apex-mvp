import { useMemo, useState } from "react";
import LineaCompras from "./LineaCompras.jsx";
import Chat from "./Chat.jsx";
import { SEGMENTOS, cop, usd, fecha } from "../utils.js";

export default function Fichas({ datos, seleccion, setSeleccion, chatUrl, log }) {
  const [q, setQ] = useState("");
  const [segmento, setSegmento] = useState("Todos");

  const lista = useMemo(() => {
    const t = q.trim().toLowerCase();
    return datos.clientes.filter(
      (f) => (segmento === "Todos" || f.segmento === segmento) && (f.nombre + " " + f.id).toLowerCase().includes(t)
    );
  }, [datos, q, segmento]);

  const ficha = datos.clientes.find((f) => f.id === seleccion) ?? lista[0];

  return (
    <div className="dos-columnas">
      <aside>
        <label className="campo">
          Buscar cliente
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nombre o ID, por ejemplo C007" />
        </label>
        <label className="campo">
          Segmento
          <select value={segmento} onChange={(e) => setSegmento(e.target.value)}>
            {["Todos", ...SEGMENTOS].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <ul className="lista">
          {lista.map((f) => (
            <li key={f.id}>
              <button onClick={() => setSeleccion(f.id)} aria-current={ficha?.id === f.id ? "true" : undefined}>
                <span>{f.nombre}</span>
                <span className="marcas">
                  {f.alerta && <span className="insignia alerta" title="Ciclo vencido">Vencido</span>}
                  <span className={`insignia seg-${f.segmento}`}>{f.segmento}</span>
                </span>
              </button>
            </li>
          ))}
          {!lista.length && <li className="vacio">Ningún cliente coincide. Cambia la búsqueda o el segmento.</li>}
        </ul>
      </aside>

      {ficha && (
        <article className="ficha">
          <h2>{ficha.nombre}</h2>
          <p className="marcas">
            <span className={`insignia seg-${ficha.segmento}`}>{ficha.segmento}</span>
            {ficha.base_instalada && <span className="insignia neutro">Base instalada</span>}
            {ficha.alerta && <span className="insignia alerta">Ciclo vencido</span>}
          </p>

          <dl className="datos">
            <div><dt>Total comprado</dt><dd>{cop(ficha.total_cop)}</dd></div>
            <div><dt>Ticket promedio</dt><dd>{cop(ficha.ticket_promedio_cop)}</dd></div>
            <div><dt>Última compra</dt><dd>{fecha(ficha.ultima_compra)}</dd></div>
            <div><dt>Ciclo habitual</dt><dd>{ficha.ciclo_dias != null ? `${Math.round(ficha.ciclo_dias)} días` : "n/d (una sola compra)"}</dd></div>
          </dl>

          <LineaCompras ficha={ficha} hoy={datos.generado} />

          <h3>Qué se le ha vendido</h3>
          <div className="tabla-scroll">
            <table>
              <caption className="solo-lectores">Compras de {ficha.nombre}</caption>
              <thead>
                <tr><th>Fecha</th><th>Producto</th><th className="num">Valor (COP)</th><th className="num">TRM</th><th className="num">Valor (USD)</th></tr>
              </thead>
              <tbody>
                {[...ficha.compras].reverse().map((c, i) => (
                  <tr key={i}>
                    <td>{fecha(c.fecha)}</td>
                    <td>{c.producto}</td>
                    <td className="num">{cop(c.valor_cop)}</td>
                    <td className="num">{c.trm != null ? c.trm.toLocaleString("es-CO", { maximumFractionDigits: 0 }) : "n/d"}</td>
                    <td className="num">{usd(c.valor_usd)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Chat key={ficha.id} ficha={ficha} chatUrl={chatUrl} log={log} />
        </article>
      )}
    </div>
  );
}

import { useEffect, useMemo, useRef, useState } from "react";
import LineaCompras from "./LineaCompras.jsx";
import Chat from "./Chat.jsx";
import useMovil from "../useMovil.js";
import { SEGMENTOS, cop, usd, fecha } from "../utils.js";

export default function Fichas({ datos, seleccion, setSeleccion, chatUrl, log }) {
  const [q, setQ] = useState("");
  const [segmento, setSegmento] = useState("Todos");
  const movil = useMovil();
  // En móvil la ficha se abre en una ventana emergente (hoja inferior); si se llega desde Alertas, ya viene abierta.
  const [abierta, setAbierta] = useState(() => movil && seleccion != null);
  const dialogo = useRef(null);

  const lista = useMemo(() => {
    const t = q.trim().toLowerCase();
    return datos.clientes.filter(
      (f) => (segmento === "Todos" || f.segmento === segmento) && (f.nombre + " " + f.id).toLowerCase().includes(t)
    );
  }, [datos, q, segmento]);

  const ficha = datos.clientes.find((f) => f.id === seleccion) ?? lista[0];

  // <dialog> nativo: el navegador se encarga del foco, de la tecla Escape y de bloquear lo de atrás.
  useEffect(() => {
    const d = dialogo.current;
    if (!d) return;
    if (movil && abierta && !d.open) d.showModal();
    if ((!movil || !abierta) && d.open) d.close();
  }, [movil, abierta, ficha?.id]);

  useEffect(() => {
    if (!movil) setAbierta(false);
  }, [movil]);

  const elegir = (id) => {
    setSeleccion(id);
    if (movil) {
      setAbierta(true);
      log?.("info", `Ficha ${id} abierta en ventana emergente (móvil)`);
    }
  };

  const detalle = ficha && (
    <>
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
    </>
  );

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
              <button onClick={() => elegir(f.id)} aria-current={ficha?.id === f.id ? "true" : undefined} aria-haspopup={movil ? "dialog" : undefined}>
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

      {!movil && ficha && <article className="ficha">{detalle}</article>}

      {movil && ficha && (
        <dialog
          ref={dialogo}
          className="popout"
          aria-label={`Ficha de ${ficha.nombre}`}
          onClose={() => setAbierta(false)}
          onClick={(e) => e.target === dialogo.current && dialogo.current.close()}
        >
          <div className="popout-barra">
            <strong>{ficha.nombre}</strong>
            <button className="boton secundario" onClick={() => dialogo.current.close()}>Cerrar</button>
          </div>
          <article className="ficha">{detalle}</article>
        </dialog>
      )}
    </div>
  );
}

import { useEffect, useMemo, useRef, useState } from "react";
import LineaCompras from "./LineaCompras.jsx";
import Chat from "./Chat.jsx";
import useMovil from "../useMovil.js";
import Paginacion from "./Paginacion.jsx";
import Estrella from "./Estrella.jsx";
import EstadoSeguimiento from "./EstadoSeguimiento.jsx";
import { useLista } from "../hooks/useLista.js";
import { SEGMENTOS, cop, usd, fecha, descargarCSV } from "../utils.js";

const COMPARADORES = {
  nombre: (a, b) => a.nombre.localeCompare(b.nombre, "es"),
  retraso: (a, b) => a.dias_retraso - b.dias_retraso,
  total: (a, b) => a.total_cop - b.total_cop,
  reciente: (a, b) => a.ultima_compra.localeCompare(b.ultima_compra),
};
const ORDENES = [
  ["nombre", 1, "Nombre (A–Z)"],
  ["retraso", -1, "Mayor retraso"],
  ["total", -1, "Mayor total comprado"],
  ["reciente", -1, "Compra más reciente"],
  ["reciente", 1, "Compra más antigua"],
];

export default function Fichas({ seg, contactar, datos, seleccion, setSeleccion, chatUrl, log, favs, alternarFav }) {
  const [segmento, setSegmento] = useState("Todos");
  const [estado, setEstado] = useState("Todos");
  const movil = useMovil();
  // En móvil la ficha se abre en una ventana emergente (hoja inferior); si se llega desde Alertas, ya viene abierta.
  const [abierta, setAbierta] = useState(() => movil && seleccion != null);
  const dialogo = useRef(null);

  const filtrar = useMemo(
    () => (c, t) =>
      (segmento === "Todos" || c.segmento === segmento) &&
      (estado === "Todos" || (estado === "alerta" && c.alerta) || (estado === "base" && c.base_instalada) || (estado === "fav" && favs?.has(c.id))) &&
      (!t || (c.nombre + " " + c.id).toLowerCase().includes(t)),
    [segmento, estado, favs]
  );
  const L = useLista(datos.clientes, { filtrar, comparadores: COMPARADORES, ordenInicial: { clave: "nombre", dir: 1 }, tamano: 25 });
  const lista = L.filtrados;
  const q = L.q;

  const ficha = datos.clientes.find((f) => f.id === seleccion) ?? lista[0];
  const exportarFicha = () => descargarCSV(`ficha_${ficha.id}.csv`, ficha.compras.map((c) => ({ cliente: ficha.nombre, ...c })));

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
      <div className="fila-titulo"><h2>{ficha.nombre} <Estrella activo={favs?.has(ficha.id)} alternar={() => alternarFav?.(ficha.id)} nombre={ficha.nombre} /></h2><span className="acciones-ficha"><button className="boton" onClick={() => contactar?.(ficha)}>Contactar</button><button className="boton secundario" onClick={exportarFicha}>Compras CSV</button><button className="boton secundario" onClick={() => window.print()}>Imprimir</button></span></div>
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
        <div><dt>Próxima compra estimada</dt><dd>{ficha.proxima_compra ? fecha(ficha.proxima_compra) : "n/d"}</dd></div>
        <div><dt>Producto sugerido</dt><dd>{ficha.producto_sugerido ? `${ficha.producto_sugerido} (${ficha.producto_veces} de ${ficha.producto_de} compras)` : "n/d"}</dd></div>
        <div><dt>Prioridad</dt><dd><span className={`prio ${ficha.nivel}`}>{ficha.prioridad}</span></dd></div>
      </dl>

      <section className="seguimiento-ficha" aria-label="Seguimiento de la alerta">
        <div className="fila-titulo">
          <h3>Seguimiento</h3>
          <EstadoSeguimiento valor={seg?.mapa[ficha.id]?.estado} nombre={ficha.nombre} deshabilitado={!seg?.puede} cambiar={(e) => seg.guardar(ficha.id, { estado: e })} />
        </div>
        <label className="campo">
          Nota del equipo
          <textarea rows={2} key={ficha.id} defaultValue={seg?.mapa[ficha.id]?.nota ?? ""} disabled={!seg?.puede} placeholder="Ej.: Hablé con compras, piden cotización para el lunes" onBlur={(e) => e.target.value !== (seg?.mapa[ficha.id]?.nota ?? "") && seg.guardar(ficha.id, { nota: e.target.value })} />
        </label>
        {seg?.mapa[ficha.id]?.por && <p className="suave">Último cambio: {seg.mapa[ficha.id].por}{seg.mapa[ficha.id].fecha ? `, ${new Date(seg.mapa[ficha.id].fecha).toLocaleDateString("es-CO")}` : ""}</p>}
        <p className="suave">{seg?.compartido ? "Compartido con el equipo." : "Guardado solo en este navegador."}</p>
      </section>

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
          <input type="search" value={q} onChange={(e) => L.setQ(e.target.value)} placeholder="Nombre o ID, por ejemplo C007" />
        </label>
        <div className="fila-campos">
          <label className="campo">
            Segmento
            <select value={segmento} onChange={(e) => setSegmento(e.target.value)}>
              {["Todos", ...SEGMENTOS].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label className="campo">
            Estado
            <select value={estado} onChange={(e) => setEstado(e.target.value)}>
              <option value="Todos">Todos</option>
              <option value="alerta">Ciclo vencido</option>
              <option value="base">Base instalada</option>
              <option value="fav">Favoritos ★</option>
            </select>
          </label>
        </div>
        <label className="campo">
          Ordenar por
          <select value={`${L.orden.clave}|${L.orden.dir}`} onChange={(e) => { const [k, d] = e.target.value.split("|"); L.setOrden({ clave: k, dir: Number(d) }); }}>
            {ORDENES.map(([k, d, t]) => (
              <option key={t} value={`${k}|${d}`}>{t}</option>
            ))}
          </select>
        </label>
        <p className="contador-lista" aria-live="polite">{lista.length.toLocaleString("es-CO")} de {datos.clientes.length.toLocaleString("es-CO")} clientes</p>
        <ul className="lista">
          {L.visibles.map((f) => (
            <li key={f.id}>
              <button onClick={() => elegir(f.id)} aria-current={ficha?.id === f.id ? "true" : undefined} aria-haspopup={movil ? "dialog" : undefined}>
                <span>{favs?.has(f.id) ? "★ " : ""}{f.nombre}</span>
                <span className="marcas">
                  {f.alerta && <span className="insignia alerta" title="Ciclo vencido">Vencido</span>}
                  <span className={`insignia seg-${f.segmento}`}>{f.segmento}</span>
                </span>
              </button>
            </li>
          ))}
          {!lista.length && <li className="vacio">Ningún cliente coincide. Cambia la búsqueda o los filtros.</li>}
        </ul>
        <Paginacion total={lista.length} pagina={L.pagina} paginas={L.paginas} setPagina={L.setPagina} porPagina={L.porPagina} etiqueta="clientes" />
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

import { useMemo, useState } from "react";
import Paginacion from "./Paginacion.jsx";
import Estrella from "./Estrella.jsx";
import EstadoSeguimiento from "./EstadoSeguimiento.jsx";
import { ESTADOS } from "../hooks/useSeguimiento.js";
import { useLista } from "../hooks/useLista.js";
import { cop, fecha, descargarCSV, SEGMENTOS } from "../utils.js";
import { ETIQUETA_NIVEL } from "../prioridad.js";

const num = (k) => (a, b) => (a[k] ?? -1) - (b[k] ?? -1);
const COMPARADORES = {
  prioridad: num("prioridad"),
  nombre: (a, b) => a.nombre.localeCompare(b.nombre, "es"),
  segmento: (a, b) => a.segmento.localeCompare(b.segmento, "es"),
  ultima_compra: (a, b) => a.ultima_compra.localeCompare(b.ultima_compra),
  dias_sin_compra: num("dias_sin_compra"),
  ciclo_dias: num("ciclo_dias"),
  dias_retraso: num("dias_retraso"),
  compras_12m: num("compras_12m"),
  total_cop: num("total_cop"),
  proxima_compra: (a, b) => (a.proxima_compra ?? "9999").localeCompare(b.proxima_compra ?? "9999"),
};
const COLUMNAS = [
  ["nombre", "Cliente", false],
  ["prioridad", "Prioridad", true],
  ["segmento", "Segmento", false],
  ["ultima_compra", "Última compra", false],
  ["dias_sin_compra", "Días sin comprar", true],
  ["ciclo_dias", "Ciclo habitual", true],
  ["dias_retraso", "Retraso", true],
  ["compras_12m", "Compras 12 m", true],
  ["total_cop", "Total comprado", true],
  ["proxima_compra", "Próxima compra", false],
];

// Tabla de clientes con buscador, filtros, orden por columna y paginación. Sirve para «Clientes» (todos) y «Alertas» (solo ciclo vencido).
export default function TablaClientes({ datos, verFicha, contactar, seg, puedeExportar = true, soloAlertas = false, favs, alternarFav }) {
  const [segmento, setSegmento] = useState("Todos");
  const [estado, setEstado] = useState("Todos");
  const [minRetraso, setMinRetraso] = useState(0);
  const [gestion, setGestion] = useState("Todos");

  const base = useMemo(() => (soloAlertas ? datos.clientes.filter((c) => c.alerta) : datos.clientes), [datos, soloAlertas]);
  const filtrar = useMemo(
    () => (c, t) =>
      (segmento === "Todos" || c.segmento === segmento) &&
      (estado === "Todos" ||
        (estado === "alerta" && c.alerta) ||
        (estado === "aldia" && !c.alerta) ||
        (estado === "base" && c.base_instalada) ||
        (estado === "fav" && favs?.has(c.id))) &&
      c.dias_retraso >= minRetraso &&
      (gestion === "Todos" || (seg?.mapa[c.id]?.estado ?? "pendiente") === gestion) &&
      (!t || (c.nombre + " " + c.id).toLowerCase().includes(t)),
    [segmento, estado, minRetraso, favs, gestion, seg?.mapa]
  );
  const L = useLista(base, {
    filtrar,
    comparadores: COMPARADORES,
    ordenInicial: soloAlertas ? { clave: "prioridad", dir: -1 } : { clave: "nombre", dir: 1 },
  });
  const hayFiltros = L.q || segmento !== "Todos" || estado !== "Todos" || minRetraso > 0 || gestion !== "Todos";
  const limpiar = () => {
    L.setQ("");
    setSegmento("Todos");
    setEstado("Todos");
    setMinRetraso(0);
    setGestion("Todos");
  };

  const exportar = () =>
    descargarCSV(
      `${soloAlertas ? "alertas" : "clientes"}_${datos.generado}.csv`,
      L.filtrados.map((f) => ({
        id: f.id,
        cliente: f.nombre,
        segmento: f.segmento,
        base_instalada: f.base_instalada ? "Sí" : "No",
        ultima_compra: f.ultima_compra,
        dias_sin_compra: f.dias_sin_compra,
        prioridad: f.prioridad,
        ciclo_habitual_dias: f.ciclo_dias != null ? Math.round(f.ciclo_dias) : "",
        dias_de_retraso: f.dias_retraso,
        compras_12m: f.compras_12m,
        total_comprado_cop: f.total_cop,
        proxima_compra: f.proxima_compra ?? "",
        producto_sugerido: f.producto_sugerido ?? "",
        seguimiento: seg?.mapa[f.id]?.estado ?? "pendiente",
      }))
    );

  return (
    <section>
      <div className="fila-titulo">
        <h2>{soloAlertas ? "Clientes con el ciclo de compra vencido" : "Todos los clientes"}</h2>
        {puedeExportar && (
          <button className="boton" onClick={exportar} disabled={!L.filtrados.length}>
            Descargar CSV ({L.filtrados.length.toLocaleString("es-CO")})
          </button>
        )}
      </div>
      <p className="suave">
        {soloAlertas
          ? "Arriba están los que llevan más tiempo sin comprar frente a lo habitual. Toca un encabezado para ordenar."
          : "Busca por nombre o ID, filtra y ordena por cualquier columna. Toca un cliente para abrir su ficha 360°."}
      </p>

      <div className="filtros" role="search">
        <label className="campo grande">
          Buscar
          <input type="search" value={L.q} onChange={(e) => L.setQ(e.target.value)} placeholder="Nombre o ID" />
        </label>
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
            {!soloAlertas && <option value="alerta">Ciclo vencido</option>}
            {!soloAlertas && <option value="aldia">Al día</option>}
            <option value="base">Con base instalada</option>
            <option value="fav">Favoritos ★</option>
          </select>
        </label>
        <label className="campo">
          Retraso mínimo
          <select value={minRetraso} onChange={(e) => setMinRetraso(Number(e.target.value))}>
            {[0, 30, 60, 90, 180].map((n) => (
              <option key={n} value={n}>{n ? `${n}+ días` : "Cualquiera"}</option>
            ))}
          </select>
        </label>
        <label className="campo">
          Seguimiento
          <select value={gestion} onChange={(e) => setGestion(e.target.value)}>
            <option value="Todos">Todos</option>
            {ESTADOS.map(([k, tx]) => (
              <option key={k} value={k}>{tx}</option>
            ))}
          </select>
        </label>
        {hayFiltros && <button className="boton secundario limpiar" onClick={limpiar}>Limpiar filtros</button>}
      </div>

      {!L.filtrados.length ? (
        <p className="vacio">Ningún cliente coincide con estos filtros.</p>
      ) : (
        <div className="tabla-scroll">
          <table className="ordenable">
            <caption className="solo-lectores">Clientes, página {L.pagina} de {L.paginas}</caption>
            <thead>
              <tr>
                <th aria-label="Favorito" />
                {COLUMNAS.map(([k, t, n]) => (
                  <th key={k} className={n ? "num" : ""} aria-sort={L.orden.clave === k ? (L.orden.dir === 1 ? "ascending" : "descending") : "none"}>
                    <button className="th-boton" onClick={() => L.ordenarPor(k)}>
                      {t}
                      <span aria-hidden="true">{L.orden.clave === k ? (L.orden.dir === 1 ? " ▲" : " ▼") : ""}</span>
                    </button>
                  </th>
                ))}
                <th>Seguimiento</th>
                <th aria-label="Acciones" />
              </tr>
            </thead>
            <tbody>
              {L.visibles.map((f) => (
                <tr key={f.id}>
                  <td><Estrella activo={favs?.has(f.id)} alternar={() => alternarFav?.(f.id)} nombre={f.nombre} /></td>
                  <td><button className="enlace" onClick={() => verFicha(f.id)}>{f.nombre}</button> <span className="id-suave">{f.id}</span></td>
                  <td className="num"><span className={`prio ${f.nivel}`} title={f.motivos.join(" · ") || "Sin motivos destacados"}>{f.prioridad} · {ETIQUETA_NIVEL[f.nivel]}</span></td>
                  <td><span className={`insignia seg-${f.segmento}`}>{f.segmento}</span></td>
                  <td>{fecha(f.ultima_compra)}</td>
                  <td className="num">{f.dias_sin_compra}</td>
                  <td className="num">{f.ciclo_dias != null ? `${Math.round(f.ciclo_dias)} días` : "n/d"}</td>
                  <td className={`num ${f.alerta ? "retraso-celda" : ""}`}>{f.alerta ? `${f.dias_retraso} días` : "—"}</td>
                  <td className="num">{f.compras_12m}</td>
                  <td className="num">{cop(f.total_cop)}</td>
                  <td title={f.producto_sugerido ? `Producto sugerido: ${f.producto_sugerido}` : undefined}>{f.proxima_compra ? fecha(f.proxima_compra) : "n/d"}</td>
                  <td><EstadoSeguimiento valor={seg?.mapa[f.id]?.estado} nombre={f.nombre} deshabilitado={!seg?.puede} cambiar={(e) => seg.guardar(f.id, { estado: e })} /></td>
                  <td><button className="boton secundario mini" onClick={() => contactar?.(f)}>Contactar</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Paginacion total={L.filtrados.length} pagina={L.pagina} paginas={L.paginas} setPagina={L.setPagina} porPagina={L.porPagina} setPorPagina={L.setPorPagina} etiqueta="clientes" />
    </section>
  );
}

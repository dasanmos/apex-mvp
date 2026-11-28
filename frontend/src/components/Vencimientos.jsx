import { useMemo, useState } from "react";
import Paginacion from "./Paginacion.jsx";
import { useLista } from "../hooks/useLista.js";
import { fecha, descargarCSV } from "../utils.js";

const RANGOS = [
  ["todos", "Todos"],
  ["vencidos", "Vencidos"],
  ["15", "Próximos 15 días"],
  ["30", "Próximos 30 días"],
  ["90", "Próximos 90 días"],
  ["mas", "Más de 90 días"],
];
const enRango = (d, r) =>
  r === "todos" || (r === "vencidos" ? d < 0 : r === "mas" ? d > 90 : d >= 0 && d <= Number(r));
const COMPARADORES = {
  nombre: (a, b) => a.nombre.localeCompare(b.nombre, "es"),
  producto: (a, b) => a.producto.localeCompare(b.producto, "es"),
  unidades: (a, b) => a.unidades - b.unidades,
  fecha_fin: (a, b) => a.fecha_fin.localeCompare(b.fecha_fin),
  dias: (a, b) => a.dias - b.dias,
};
const COLS = [["nombre", "Cliente"], ["producto", "Servicio o licencia"], ["unidades", "Unidades"], ["fecha_fin", "Fecha de fin"], ["dias", "Estado"]];
const tono = (d) => (d < 0 ? "rosa" : d <= 15 ? "naranja" : d <= 45 ? "amarillo" : "verde");

export default function Vencimientos({ datos, verFicha, contactar, puedeExportar = true }) {
  const [rango, setRango] = useState("30");
  const [producto, setProducto] = useState("Todos");
  const items = datos.panel?.vencimientos ?? [];
  const productos = useMemo(() => ["Todos", ...new Set(items.map((v) => v.producto))].sort((a, b) => (a === "Todos" ? -1 : b === "Todos" ? 1 : a.localeCompare(b, "es"))), [items]);
  const filtrar = useMemo(
    () => (v, t) => enRango(v.dias, rango) && (producto === "Todos" || v.producto === producto) && (!t || (v.nombre + " " + v.cliente_id + " " + v.producto).toLowerCase().includes(t)),
    [rango, producto]
  );
  const L = useLista(items, { filtrar, comparadores: COMPARADORES, ordenInicial: { clave: "dias", dir: 1 } });
  const conteo = (r) => items.filter((v) => enRango(v.dias, r)).length;

  if (!datos.panel) return <p className="vacio tarjeta">Los vencimientos salen de la base instalada: carga los archivos CSV o Excel para verlos.</p>;

  const etiqueta = (d) => (d < 0 ? `Venció hace ${-d} d` : d === 0 ? "Vence hoy" : `Vence en ${d} d`);
  const exportar = () =>
    descargarCSV(`vencimientos_${datos.generado}.csv`, L.filtrados.map((v) => ({ id: v.cliente_id, cliente: v.nombre, servicio: v.producto, unidades: v.unidades, fecha_fin: v.fecha_fin, dias_para_vencer: v.dias })));

  return (
    <section>
      <div className="fila-titulo">
        <h2>Servicios y licencias por vencer</h2>
        {puedeExportar && <button className="boton" onClick={exportar} disabled={!L.filtrados.length}>Descargar CSV ({L.filtrados.length.toLocaleString("es-CO")})</button>}
      </div>
      <p className="suave">Base instalada con fecha de fin, para hablarle al cliente antes de que se le venza.</p>
      <div className="chips-filtro" role="group" aria-label="Rango de vencimiento">
        {RANGOS.map(([k, t]) => (
          <button key={k} className="chip-filtro" aria-pressed={rango === k} onClick={() => setRango(k)}>
            {t} <b>{conteo(k)}</b>
          </button>
        ))}
      </div>
      <div className="filtros" role="search">
        <label className="campo grande">
          Buscar
          <input type="search" value={L.q} onChange={(e) => L.setQ(e.target.value)} placeholder="Cliente, ID o servicio" />
        </label>
        <label className="campo">
          Servicio
          <select value={producto} onChange={(e) => setProducto(e.target.value)}>
            {productos.map((p) => <option key={p}>{p}</option>)}
          </select>
        </label>
      </div>
      {!L.filtrados.length ? (
        <p className="vacio">Nada en este rango.</p>
      ) : (
        <div className="tabla-scroll">
          <table className="ordenable">
            <caption className="solo-lectores">Vencimientos, página {L.pagina} de {L.paginas}</caption>
            <thead>
              <tr>
                {COLS.map(([k, t]) => (
                  <th key={k} className={k === "unidades" ? "num" : ""} aria-sort={L.orden.clave === k ? (L.orden.dir === 1 ? "ascending" : "descending") : "none"}>
                    <button className="th-boton" onClick={() => L.ordenarPor(k)}>{t}<span aria-hidden="true">{L.orden.clave === k ? (L.orden.dir === 1 ? " ▲" : " ▼") : ""}</span></button>
                  </th>
                ))}
                <th aria-label="Acciones" />
              </tr>
            </thead>
            <tbody>
              {L.visibles.map((v, i) => (
                <tr key={`${v.cliente_id}-${v.producto}-${v.fecha_fin}-${i}`}>
                  <td><button className="enlace" onClick={() => verFicha(v.cliente_id)}>{v.nombre}</button> <span className="id-suave">{v.cliente_id}</span></td>
                  <td>{v.producto}</td>
                  <td className="num">{v.unidades}</td>
                  <td>{fecha(v.fecha_fin)}</td>
                  <td><span className={`chip ${tono(v.dias)}`}>{etiqueta(v.dias)}</span></td>
                  <td><button className="boton secundario mini" onClick={() => { const c = datos.clientes.find((x) => x.id === v.cliente_id); if (c) contactar?.(c, v); }}>Contactar</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Paginacion total={L.filtrados.length} pagina={L.pagina} paginas={L.paginas} setPagina={L.setPagina} porPagina={L.porPagina} setPorPagina={L.setPorPagina} etiqueta="servicios" />
    </section>
  );
}

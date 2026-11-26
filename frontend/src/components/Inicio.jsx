import { useRef, useState } from "react";
import Icono from "./Icono.jsx";

const kb = (b) => (b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(0.1, b / 1024).toFixed(1)} KB`);
const cuando = (iso) => new Date(iso).toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short" });

const TABLAS = [
  ["Clientes", "cliente_id, fecha_alta, nombre", true],
  ["Ventas", "venta_id, cliente_id, fecha, producto_id, cantidad, precio_unitario, moneda, descuento_pct, estado", true],
  ["Productos", "producto_id, nombre, precio_lista", false],
  ["TRM", "fecha, cop_por_usd", false],
  ["Base instalada", "instalacion_id, cliente_id, producto_id, unidades, fecha_inicio, fecha_fin", false],
];

// Módulo de inicio: cargar archivos (arrastrar y soltar), datos de ejemplo y estado de la base local.
export default function Inicio({ datos, fuente, historial, espacio, puedeCargar, cargando, cargarArchivos, cargarEjemplo, borrar, ir }) {
  const [encima, setEncima] = useState(false);
  const [confirmar, setConfirmar] = useState(false);
  const entrada = useRef(null);

  const soltar = (e) => {
    e.preventDefault();
    setEncima(false);
    if (puedeCargar && e.dataTransfer.files.length) cargarArchivos([...e.dataTransfer.files]);
  };

  return (
    <section className="inicio">
      <div className="heroe tarjeta" style={{ "--i": 0 }}>
        <div>
          <p className="etiqueta-heroe">Reto 4 · IA en operaciones</p>
          <h2>{datos ? `${datos.resumen.clientes} clientes listos para revisar` : "Bienvenido a la ficha 360°"}</h2>
          <p>
            {datos
              ? `${datos.resumen.alertas} superaron su ciclo habitual de compra. Corte: ${datos.generado}.`
              : "Reúna en un solo lugar lo que compró cada cliente y reciba alertas cuando supere su ciclo habitual de compra."}
          </p>
          {datos && (
            <div className="heroe-acciones">
              <button className="boton" onClick={() => ir("panel")}>Ver el panel</button>
              <button className="boton claro" onClick={() => ir("alertas")}>Ver alertas</button>
            </div>
          )}
        </div>
        <div className="orbita" aria-hidden="true">
          <span /><span /><span />
          <strong>360°</strong>
        </div>
      </div>

      {puedeCargar ? (
        <div
          className={`zona-carga tarjeta ${encima ? "encima" : ""} ${cargando ? "cargando" : ""}`}
          style={{ "--i": 1 }}
          onDragOver={(e) => {
            e.preventDefault();
            setEncima(true);
          }}
          onDragLeave={() => setEncima(false)}
          onDrop={soltar}
        >
          <span className="zona-icono"><Icono nombre="subir" tam={30} /></span>
          <h3>{cargando ? "Procesando archivos…" : "Arrastre aquí sus archivos CSV, Excel o JSON"}</h3>
          <p className="suave">Se procesan en este navegador y se guardan en su base local. No se envían a ningún servidor.</p>
          <div className="heroe-acciones">
            <button className="boton" onClick={() => entrada.current?.click()} disabled={cargando}>Elegir archivos</button>
            <button className="boton secundario" onClick={cargarEjemplo} disabled={cargando}>
              <Icono nombre="chispa" tam={16} /> Usar datos de ejemplo
            </button>
          </div>
          <input
            ref={entrada}
            type="file"
            multiple
            hidden
            accept=".csv,.xlsx,.json,application/json,text/csv"
            onChange={(e) => {
              const a = [...e.target.files];
              e.target.value = "";
              if (a.length) cargarArchivos(a);
            }}
          />
        </div>
      ) : (
        <div className="tarjeta" style={{ "--i": 1 }}>
          <h3>Rol de consulta</h3>
          <p className="suave">Su rol puede ver la información, pero no cargar archivos. Pídale a un analista o administrador que los cargue en este equipo.</p>
        </div>
      )}

      <div className="fila dos">
        <div className="tarjeta" style={{ "--i": 2 }}>
          <div className="fila-titulo">
            <h3><Icono nombre="base" tam={18} /> Base de datos local</h3>
            {fuente && <span className="chip verde">Guardada</span>}
          </div>
          {fuente ? (
            <>
              <dl className="datos compactos">
                <div><dt>Última carga</dt><dd>{cuando(fuente.guardado)}</dd></div>
                <div><dt>Origen</dt><dd>{fuente.tipo === "ejemplo" ? "Datos de ejemplo" : fuente.tipo === "json" ? "JSON procesado" : "CSV / Excel"}</dd></div>
                {espacio && <div><dt>Espacio usado</dt><dd>{kb(espacio.usado)}</dd></div>}
              </dl>
              {fuente.archivos?.length > 0 && (
                <ul className="lista-archivos">
                  {fuente.archivos.map((a) => (
                    <li key={a.nombre}><Icono nombre="ficha" tam={16} /> {a.nombre} <small>{kb(a.tamano)}</small></li>
                  ))}
                </ul>
              )}
              {puedeCargar &&
                (confirmar ? (
                  <div className="confirmar" role="alert">
                    <p>¿Borrar los datos guardados en este navegador? No se puede deshacer.</p>
                    <button className="boton peligro" onClick={() => { setConfirmar(false); borrar(); }}>Sí, borrar</button>
                    <button className="boton secundario" onClick={() => setConfirmar(false)}>Cancelar</button>
                  </div>
                ) : (
                  <button className="boton secundario texto-peligro" onClick={() => setConfirmar(true)}>
                    <Icono nombre="borrar" tam={16} /> Borrar datos locales
                  </button>
                ))}
            </>
          ) : (
            <p className="suave">Todavía no hay datos guardados. Al cargar archivos quedan en IndexedDB y siguen aquí aunque recargue la página.</p>
          )}
        </div>

        <div className="tarjeta" style={{ "--i": 3 }}>
          <h3>Historial de cargas</h3>
          {historial.length ? (
            <ol className="historial">
              {historial.slice(0, 8).map((h, k) => (
                <li key={h.id} style={{ "--k": k }}>
                  <span className="punto-hist" />
                  <div>
                    <strong>{h.descripcion}</strong>
                    <small>{cuando(h.fecha)} · {h.clientes} clientes · {h.alertas} alertas</small>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p className="suave">Aquí aparecerá cada carga con su fecha y sus conteos (sin los datos).</p>
          )}
        </div>
      </div>

      <div className="tarjeta" style={{ "--i": 4 }}>
        <h3>Qué archivos subir</h3>
        <p className="suave">Las columnas se reconocen aunque tengan mayúsculas, tildes o espacios («Cliente ID» = cliente_id). Se aceptan CSV con coma o punto y coma, fechas AAAA-MM-DD o DD/MM/AAAA y números como 1.234.567,50.</p>
        <div className="tabla-scroll">
          <table>
            <thead><tr><th>Tabla</th><th>Columnas</th><th>¿Obligatoria?</th></tr></thead>
            <tbody>
              {TABLAS.map(([t, c, o]) => (
                <tr key={t}><td><strong>{t}</strong></td><td className="celda-ancha"><code>{c}</code></td><td>{o ? <span className="chip naranja">Sí</span> : <span className="chip">Opcional</span>}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

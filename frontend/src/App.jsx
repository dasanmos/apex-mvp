import { useCallback, useEffect, useState } from "react";
import Registro from "./components/Registro.jsx";
import Resumen from "./components/Resumen.jsx";
import Fichas from "./components/Fichas.jsx";
import Alertas from "./components/Alertas.jsx";
import Calidad from "./components/Calidad.jsx";
import { fecha, validarDatos } from "./utils.js";
import { leerArchivos } from "./lector.js";
import Usuarios from "./components/Usuarios.jsx";
import { useSesion, puede } from "./auth/Sesion.jsx";

const VISTAS = [
  ["resumen", "Resumen"],
  ["fichas", "Fichas"],
  ["alertas", "Alertas"],
  ["calidad", "Calidad de datos"],
  ["registro", "Registro"],
];

export default function App() {
  const { rol, perfil, cerrarSesion, conLogin } = useSesion();
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState("");
  const [vista, setVista] = useState("resumen");
  const [seleccion, setSeleccion] = useState(null);
  const [config, setConfig] = useState({ chatUrl: "" });
  const [logs, setLogs] = useState([]);

  // Registro de eventos de la sesión (nivel: info, aviso o error). Nunca recibe datos de clientes ni texto de preguntas.
  const log = useCallback((nivel, mensaje) => setLogs((l) => [...l, { t: new Date(), nivel, mensaje }].slice(-200)), []);

  // config.json se puede editar en el sitio publicado, sin recompilar (ahí va la URL del chat de AWS).
  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}config.json`)
      .then((r) => (r.ok ? r.json() : {}))
      .then((c) => {
        setConfig({ chatUrl: c.chatUrl || "" });
        log("info", c.chatUrl ? "Chat con IA activo (AWS y OpenRouter)" : "Chat en modo sin conexión (por reglas)");
      })
      .catch(() => log("aviso", "No se pudo leer config.json; el chat queda en modo sin conexión"));
  }, [log]);

  const [detectadas, setDetectadas] = useState([]);

  // Acepta uno o varios archivos: CSV/Excel (clientes, ventas, TRM, productos, base instalada) o el JSON ya procesado.
  // Todo se procesa en el navegador; los archivos no se envían a ningún servidor.
  const cargarArchivos = async (e) => {
    const archivos = [...e.target.files];
    e.target.value = "";
    if (!archivos.length) return;
    try {
      const r = await leerArchivos(archivos);
      setDatos(r.datos);
      setDetectadas(r.detectadas);
      setError("");
      setSeleccion(null);
      setVista("resumen");
      log("info", `Archivos leídos en el navegador: ${archivos.length} (${r.detectadas.length} tipos detectados)`);
    } catch (err) {
      setError(err.message);
      log("error", `No se pudieron leer los archivos: ${err.message}`);
    }
  };

  const verFicha = (id) => {
    setSeleccion(id);
    setVista("fichas");
  };

  return (
    <>
      <header className="topbar">
        <div className="topbar-in">
          <div>
            <h1>Ficha 360° · Green Services</h1>
            <p className="sub">
              Green Services and Solutions
              {datos && ` · datos ${datos.datos}, corte ${fecha(datos.generado)}`}
            </p>
          </div>
          <nav className="pestanas" aria-label="Secciones">
            {[...VISTAS, ...(conLogin && puede(rol, "administrarUsuarios") ? [["usuarios", "Usuarios"]] : [])].map(([clave, texto]) => (
              <button key={clave} onClick={() => setVista(clave)} aria-current={vista === clave ? "page" : undefined}>
                {texto}
                {clave === "alertas" && datos && <span className="contador">{datos.resumen.alertas}</span>}
              </button>
            ))}
          </nav>
          <div className="acciones">
            {puede(rol, "cargarArchivos") && (
              <label className="boton secundario">
                Cargar archivos (CSV, Excel o JSON)
                <input type="file" multiple accept=".csv,.xlsx,.json,application/json,text/csv" onChange={cargarArchivos} hidden />
              </label>
            )}
            {cerrarSesion && (
              <button className="boton secundario" onClick={cerrarSesion} title={perfil?.correo}>
                Salir · {perfil?.nombre}
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="app">
        <main>
          {detectadas.length > 0 && (
            <details className="detectadas">
              <summary>Archivos leídos ({detectadas.length}) · procesados en su navegador, no se envían a ningún servidor</summary>
              <ul>
                {detectadas.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            </details>
          )}
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          {!datos && !error && (
            <section className="vacio">
              <h2>Aún no hay datos cargados</h2>
              {puede(rol, "cargarArchivos") ? (
                <p>Use «Cargar archivos» (arriba a la derecha) y suba clientes, ventas, productos, TRM y base instalada en CSV o Excel.</p>
              ) : (
                <p>Su rol es de consulta. Pídale a un analista o administrador que cargue los archivos.</p>
              )}
            </section>
          )}
          {datos && vista === "resumen" && <Resumen datos={datos} irAAlertas={() => setVista("alertas")} />}
          {datos && vista === "fichas" && <Fichas datos={datos} seleccion={seleccion} setSeleccion={setSeleccion} chatUrl={config.chatUrl} log={log} />}
          {datos && vista === "alertas" && <Alertas datos={datos} verFicha={verFicha} puedeExportar={puede(rol, "exportar")} />}
          {vista === "usuarios" && conLogin && puede(rol, "administrarUsuarios") && <Usuarios />}
          {datos && vista === "calidad" && <Calidad calidad={datos.calidad} />}
          {vista === "registro" && <Registro logs={logs} limpiar={() => setLogs([])} />}
        </main>
      </div>
    </>
  );
}

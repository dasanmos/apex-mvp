import { useCallback, useEffect, useState } from "react";
import Registro from "./components/Registro.jsx";
import Panel from "./components/Panel.jsx";
import Resumen from "./components/Resumen.jsx";
import { useTema } from "./tema.js";
import Fichas from "./components/Fichas.jsx";
import Alertas from "./components/Alertas.jsx";
import Calidad from "./components/Calidad.jsx";
import { fecha, validarDatos } from "./utils.js";
import { leerArchivos } from "./lector.js";
import TablaClientes from "./components/TablaClientes.jsx";
import Vencimientos from "./components/Vencimientos.jsx";
import Buscador from "./components/Buscador.jsx";
import { useFavoritos } from "./hooks/useFavoritos.js";
import Usuarios from "./components/Usuarios.jsx";
import { useSesion, puede } from "./auth/Sesion.jsx";

const VISTAS = [
  ["panel", "Panel"],
  ["resumen", "Resumen"],
  ["clientes", "Clientes"],
  ["fichas", "Fichas"],
  ["alertas", "Alertas"],
  ["vencimientos", "Vencimientos"],
  ["calidad", "Calidad de datos"],
  ["registro", "Registro"],
];

export default function App() {
  const { rol, perfil, cerrarSesion, conLogin } = useSesion();
  const [tema, alternarTema] = useTema();
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState("");
  const [vista, setVista] = useState("panel");
  const [seleccion, setSeleccion] = useState(null);
  const [config, setConfig] = useState({ chatUrl: "" });
  const [logs, setLogs] = useState([]);
  const [favs, alternarFav] = useFavoritos();
  const [buscando, setBuscando] = useState(false);

  // Ctrl+K (o «/» fuera de un campo de texto) abre la búsqueda rápida de clientes.
  useEffect(() => {
    const f = (e) => {
      const enCampo = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName);
      if ((e.key === "k" && (e.ctrlKey || e.metaKey)) || (e.key === "/" && !enCampo)) {
        e.preventDefault();
        setBuscando(true);
      }
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, []);

  // Registro de eventos de la sesión (nivel: info, aviso o error). Nunca recibe datos de clientes ni texto de preguntas.
  const log = useCallback((nivel, mensaje) => setLogs((l) => [...l, { t: new Date(), nivel, mensaje }].slice(-500)), []);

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
      const r = await leerArchivos(archivos, undefined, log);
      setDatos(r.datos);
      setDetectadas(r.detectadas);
      setError("");
      setSeleccion(null);
      setVista("panel");
    } catch (err) {
      setError(err.message);
      log("error", `Carga cancelada: ${err.message}`);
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
                {clave === "vencimientos" && datos?.panel && <span className="contador">{datos.panel.kpis.vencen_30}</span>}
              </button>
            ))}
          </nav>
          <div className="acciones">
            {datos && (
              <button className="boton secundario" onClick={() => setBuscando(true)} title="Atajo: Ctrl+K o /">
                Buscar cliente <kbd>Ctrl K</kbd>
              </button>
            )}
            <button className="tema-boton" onClick={alternarTema} aria-pressed={tema === "dark"} aria-label={tema === "dark" ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <g className="sol"><circle cx="12" cy="12" r="4.2" /><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" /></g>
                <path className="luna" d="M20.5 14.2A8.6 8.6 0 0 1 9.8 3.5a8.6 8.6 0 1 0 10.7 10.7z" />
              </svg>
              <span>{tema === "dark" ? "Claro" : "Oscuro"}</span>
            </button>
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
        <main key={vista} className="vista">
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
          {datos && vista === "panel" && <Panel datos={datos} irAAlertas={() => setVista("alertas")} verFicha={verFicha} />}
          {datos && vista === "resumen" && <Resumen datos={datos} irAAlertas={() => setVista("alertas")} />}
          {datos && vista === "fichas" && <Fichas datos={datos} seleccion={seleccion} setSeleccion={setSeleccion} chatUrl={config.chatUrl} log={log} favs={favs} alternarFav={alternarFav} />}
          {datos && vista === "clientes" && <TablaClientes datos={datos} verFicha={verFicha} puedeExportar={puede(rol, "exportar")} favs={favs} alternarFav={alternarFav} />}
          {datos && vista === "alertas" && <Alertas datos={datos} verFicha={verFicha} puedeExportar={puede(rol, "exportar")} favs={favs} alternarFav={alternarFav} />}
          {datos && vista === "vencimientos" && <Vencimientos datos={datos} verFicha={verFicha} puedeExportar={puede(rol, "exportar")} />}
          {vista === "usuarios" && conLogin && puede(rol, "administrarUsuarios") && <Usuarios log={log} />}
          {datos && vista === "calidad" && <Calidad calidad={datos.calidad} />}
          {vista === "registro" && <Registro logs={logs} limpiar={() => setLogs([])} />}
        </main>
      </div>
      {datos && <Buscador abierto={buscando} cerrar={() => setBuscando(false)} clientes={datos.clientes} elegir={verFicha} />}
    </>
  );
}

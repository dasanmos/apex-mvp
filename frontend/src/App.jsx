import { useEffect, useState } from "react";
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
];

export default function App() {
  const { rol, perfil, cerrarSesion, conLogin } = useSesion();
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState("");
  const [vista, setVista] = useState("resumen");
  const [seleccion, setSeleccion] = useState(null);
  const [config, setConfig] = useState({ chatUrl: "" });

  // Al abrir, carga el archivo de ejemplo (datos sintéticos) que viene en /public.
  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}fichas_ejemplo.json`)
      .then((r) => {
        if (!r.ok) throw new Error("No se encontró fichas_ejemplo.json. Ejecuta scripts/generar_fichas.py o carga un archivo.");
        return r.json();
      })
      .then((d) => setDatos(validarDatos(d)))
      .catch((e) => setError(e.message));
  }, []);

  // config.json se puede editar en el sitio publicado, sin recompilar (ahí va la URL del chat de AWS).
  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}config.json`)
      .then((r) => (r.ok ? r.json() : {}))
      .then((c) => setConfig({ chatUrl: c.chatUrl || "" }))
      .catch(() => {});
  }, []);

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
    } catch (err) {
      setError(err.message);
    }
  };

  const verFicha = (id) => {
    setSeleccion(id);
    setVista("fichas");
  };

  return (
    <div className="app">
      <header className="encabezado">
        <div>
          <h1>Ficha 360° de clientes</h1>
          <p className="sub">
            Green Services and Solutions
            {datos && ` · datos ${datos.datos}, corte ${fecha(datos.generado)}`}
          </p>
        </div>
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
      </header>

      <nav className="pestanas" aria-label="Secciones">
        {[...VISTAS, ...(conLogin && puede(rol, "administrarUsuarios") ? [["usuarios", "Usuarios"]] : [])].map(([clave, texto]) => (
          <button key={clave} onClick={() => setVista(clave)} aria-current={vista === clave ? "page" : undefined}>
            {texto}
            {clave === "alertas" && datos && <span className="contador">{datos.resumen.alertas}</span>}
          </button>
        ))}
      </nav>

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
        {!datos && !error && <p>Cargando datos…</p>}
        {datos && vista === "resumen" && <Resumen datos={datos} irAAlertas={() => setVista("alertas")} />}
        {datos && vista === "fichas" && <Fichas datos={datos} seleccion={seleccion} setSeleccion={setSeleccion} chatUrl={config.chatUrl} />}
        {datos && vista === "alertas" && <Alertas datos={datos} verFicha={verFicha} puedeExportar={puede(rol, "exportar")} />}
        {vista === "usuarios" && conLogin && puede(rol, "administrarUsuarios") && <Usuarios />}
        {datos && vista === "calidad" && <Calidad calidad={datos.calidad} />}
      </main>
    </div>
  );
}

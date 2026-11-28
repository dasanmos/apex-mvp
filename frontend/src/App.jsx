import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import Registro from "./components/Registro.jsx";
import Panel from "./components/Panel.jsx";
import Resumen from "./components/Resumen.jsx";
import { useTema } from "./tema.js";
import Fichas from "./components/Fichas.jsx";
import Alertas from "./components/Alertas.jsx";
import Calidad from "./components/Calidad.jsx";
import { fecha } from "./utils.js";
import { leerArchivos, construirDesdeTablas } from "./lector.js";
import { PARAMS_POR_DEFECTO } from "./cargaDatos.js";
import TablaClientes from "./components/TablaClientes.jsx";
import Vencimientos from "./components/Vencimientos.jsx";
import Buscador from "./components/Buscador.jsx";
import { useFavoritos } from "./hooks/useFavoritos.js";
import { useSeguimiento } from "./hooks/useSeguimiento.js";
import Contactar from "./components/Contactar.jsx";
import Gerencia from "./components/Gerencia.jsx";
import Presentacion from "./components/Presentacion.jsx";
import { enriquecer } from "./prioridad.js";
import Usuarios from "./components/Usuarios.jsx";
import Menu from "./components/Menu.jsx";
import Inicio from "./components/Inicio.jsx";
import Configuracion from "./components/Configuracion.jsx";
import Icono from "./components/Icono.jsx";
import useMovil from "./useMovil.js";
import { useSesion, puede } from "./auth/Sesion.jsx";
import * as db from "./db.js";
import { generarEjemplo } from "./datosEjemplo.js";

// Vistas: [clave, texto, ícono, ¿necesita datos?]. La URL (#/clave) recuerda la vista al recargar.
const GRUPOS = [
  ["General", [["inicio", "Inicio", "inicio", false], ["panel", "Panel", "panel", true], ["resumen", "Resumen", "resumen", true], ["gerencia", "Informe Gerencia", "informe", true]]],
  ["Clientes", [["clientes", "Clientes", "clientes", true], ["fichas", "Fichas 360°", "ficha", true], ["alertas", "Alertas", "alertas", true], ["vencimientos", "Vencimientos", "vencimientos", true]]],
  ["Datos", [["calidad", "Calidad de datos", "calidad", true], ["configuracion", "Configuración", "configuracion", false], ["registro", "Registro", "registro", false]]],
];
const TODAS = GRUPOS.flatMap(([g, items]) => items.map(([clave, texto, icono, necesita]) => ({ clave, texto, icono, necesita, grupo: g })));
const vistaDeUrl = () => {
  const v = window.location.hash.replace(/^#\/?/, "");
  return TODAS.some((x) => x.clave === v) || v === "usuarios" ? v : "inicio";
};
const PLEGADO = "ficha360.menu-plegado";
const reducido = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export default function App() {
  const { rol, perfil, cerrarSesion, conLogin } = useSesion();
  const [tema, alternarTema] = useTema();
  const movil = useMovil();
  const [datosBase, setDatos] = useState(null);
  const datos = useMemo(() => (datosBase ? enriquecer(datosBase) : null), [datosBase]);
  const [tablas, setTablas] = useState(null); // filas originales: permiten recalcular con otros parámetros
  const [fuente, setFuente] = useState(null); // metadatos de la última carga guardada
  const [parametros, setParametros] = useState(PARAMS_POR_DEFECTO);
  const [historial, setHistorial] = useState([]);
  const [espacio, setEspacio] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [restaurando, setRestaurando] = useState(true);
  const [error, setError] = useState("");
  const [vista, setVista] = useState(vistaDeUrl);
  const [seleccion, setSeleccion] = useState(null);
  const [config, setConfig] = useState({ chatUrl: "" });
  const [logs, setLogs] = useState([]);
  const [favs, alternarFav] = useFavoritos();
  const [buscando, setBuscando] = useState(false);
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [plegado, setPlegado] = useState(() => {
    try {
      return localStorage.getItem(PLEGADO) === "1";
    } catch {
      return false;
    }
  });
  const [avisos, setAvisos] = useState([]);
  const [destino, setDestino] = useState(null); // cliente al que se le está preparando un mensaje
  const [pres, setPres] = useState(null); // modo presentación: número de paso o null
  const entrada = useRef(null);

  const puedeCargar = puede(rol, "cargarArchivos");

  // Registro de eventos de la sesión (nivel: info, aviso o error). Nunca recibe datos de clientes ni texto de preguntas.
  const log = useCallback((nivel, mensaje) => setLogs((l) => [...l, { t: new Date(), nivel, mensaje }].slice(-500)), []);
  const avisar = useCallback((tipo, texto) => {
    const id = Math.random();
    setAvisos((a) => [...a.slice(-3), { id, tipo, texto }]);
    setTimeout(() => setAvisos((a) => a.filter((x) => x.id !== id)), 4200);
  }, []);

  const segBase = useSeguimiento({ conLogin, nombre: perfil?.nombre || perfil?.correo, avisar });
  const seg = useMemo(() => ({ ...segBase, puede: puede(rol, "seguimiento") }), [segBase, rol]);

  // ---------- Navegación con transiciones ----------
  // Cada cambio de vista pasa por la URL; así funcionan el botón «atrás» y los enlaces directos.
  useEffect(() => {
    const alCambiar = () => {
      const v = vistaDeUrl();
      const aplicar = () => flushSync(() => setVista(v));
      if (document.startViewTransition && !reducido()) document.startViewTransition(aplicar);
      else aplicar();
      window.scrollTo({ top: 0, behavior: "instant" });
    };
    window.addEventListener("hashchange", alCambiar);
    return () => window.removeEventListener("hashchange", alCambiar);
  }, []);

  const ir = useCallback((v) => {
    setMenuAbierto(false);
    if (window.location.hash !== `#/${v}`) window.location.hash = `/${v}`;
  }, []);

  const alternarPlegado = () =>
    setPlegado((p) => {
      try {
        localStorage.setItem(PLEGADO, p ? "0" : "1");
      } catch {
        /* sin almacenamiento */
      }
      return !p;
    });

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

  // ---------- Base de datos local (IndexedDB) ----------
  const refrescarMeta = useCallback(async () => {
    try {
      setHistorial(await db.leerHistorial());
      setEspacio(await db.espacio());
    } catch {
      /* sin base local */
    }
  }, []);

  // Al abrir: restaura parámetros y la última carga guardada en este navegador.
  useEffect(() => {
    (async () => {
      try {
        const p = { ...PARAMS_POR_DEFECTO, ...((await db.leer("parametros")) ?? {}) };
        setParametros(p);
        const actual = await db.leer("actual");
        if (actual) {
          const d = actual.tablas ? construirDesdeTablas(actual.tablas, p, log) : actual.datos;
          setDatos(d);
          setTablas(actual.tablas ?? null);
          setFuente(actual);
          log("info", `Datos restaurados de la base local (guardados el ${new Date(actual.guardado).toLocaleString("es-CO")})`);
        }
      } catch (e) {
        log("aviso", `Base local no disponible: ${e.message}. Los datos quedarán solo en memoria.`);
      }
      setRestaurando(false);
      refrescarMeta();
    })();
  }, [log, refrescarMeta]);

  const persistir = async (registro, d) => {
    try {
      await db.guardar("actual", registro);
      await db.agregarHistorial({
        descripcion: registro.tipo === "ejemplo" ? "Datos de ejemplo" : registro.archivos.map((a) => a.nombre).join(", "),
        clientes: d.resumen.clientes,
        alertas: d.resumen.alertas,
      });
      db.pedirPersistencia();
      log("info", "Datos guardados en la base local del navegador (IndexedDB)");
      avisar("ok", "Datos cargados y guardados en este navegador");
    } catch (e) {
      log("aviso", `No se pudo guardar en la base local: ${e.message}`);
      avisar("aviso", "Datos cargados, pero no se pudieron guardar en el navegador");
    }
    refrescarMeta();
  };

  const aplicarCarga = async ({ datos: d, tablas: t, archivos, detectadas, tipo }) => {
    const registro = { tipo, tablas: t, datos: t ? null : d, archivos, detectadas, guardado: new Date().toISOString() };
    setDatos(d);
    setTablas(t);
    setFuente(registro);
    setError("");
    setSeleccion(null);
    await persistir(registro, d);
    ir("panel");
  };

  // Acepta uno o varios archivos: CSV/Excel (clientes, ventas, TRM, productos, base instalada) o el JSON ya procesado.
  const cargarArchivos = async (archivos) => {
    if (!archivos.length || cargando) return;
    setCargando(true);
    try {
      const r = await leerArchivos(archivos, parametros, log);
      await aplicarCarga({ ...r, tipo: r.tablas ? "archivos" : "json" });
    } catch (err) {
      setError(err.message);
      log("error", `Carga cancelada: ${err.message}`);
      avisar("error", err.message);
    } finally {
      setCargando(false);
    }
  };

  const cargarEjemplo = async () => {
    setCargando(true);
    try {
      const t = generarEjemplo();
      log("info", `Datos de ejemplo generados: ${t.clientes.length} clientes, ${t.ventas.length} ventas (sintéticos)`);
      const d = construirDesdeTablas(t, parametros, log);
      await aplicarCarga({ datos: d, tablas: t, archivos: [], detectadas: ["Datos de ejemplo generados en el navegador"], tipo: "ejemplo" });
    } catch (err) {
      setError(err.message);
      log("error", `No se pudieron generar los datos de ejemplo: ${err.message}`);
    } finally {
      setCargando(false);
    }
  };

  const aplicarParametros = async (p) => {
    setParametros(p);
    if (tablas) setDatos(construirDesdeTablas(tablas, p, log));
    try {
      await db.guardar("parametros", p);
    } catch {
      /* solo en memoria */
    }
    log("info", `Reglas actualizadas: frío > ${p.umbral_frio_dias} días, frecuente ≥ ${p.min_compras_frecuente} compras, factor ${p.factor_ciclo}`);
    avisar("ok", "Reglas aplicadas: fichas y alertas recalculadas");
  };

  const borrarDatos = async () => {
    try {
      await db.borrarTodo();
    } catch {
      /* nada que borrar */
    }
    setDatos(null);
    setTablas(null);
    setFuente(null);
    setSeleccion(null);
    setParametros(PARAMS_POR_DEFECTO);
    log("info", "Datos locales borrados de este navegador");
    avisar("ok", "Datos locales borrados");
    refrescarMeta();
  };

  const contactar = useCallback((cliente, venc = null) => setDestino({ cliente, venc }), []);

  // ---------- Modo presentación ----------
  const pasosPres = useMemo(() => {
    const top = datos ? [...datos.clientes].sort((a, b) => b.prioridad - a.prioridad)[0] : null;
    return [
      { vista: "panel", titulo: "Panel", texto: "Todo el negocio en un vistazo: compras, ventas, TRM, recurrencias y tipos de cliente.", decir: "Este es el tablero: un análisis automático y cinco indicadores del último corte." },
      { vista: "panel", scroll: ".pronostico", titulo: "Pronóstico de ventas", texto: "Proyección de los próximos 3 meses con su rango de error.", decir: "Además de mirar atrás, proyecta los próximos tres meses. Es una guía, la validamos con la empresa." },
      { vista: "alertas", titulo: "Alertas por prioridad", texto: "Cada cliente tiene un puntaje de 0 a 100: arriba está a quién contactar primero.", decir: "Cada cliente tiene un puntaje de prioridad. Arriba están los que más necesitan atención hoy." },
      { vista: "alertas", titulo: "Mensaje listo", texto: "Con un clic sale el mensaje para el cliente, listo para copiar o enviar por WhatsApp o correo.", decir: "Con un clic sale el mensaje listo, con el producto que suele comprar. Y queda marcado como contactado.", contactar: top },
      { vista: "vencimientos", titulo: "Vencimientos", texto: "Servicios y licencias por vencer, para hablarle al cliente antes de que se le venzan.", decir: "Aquí se ve qué licencias vencen: pasamos de reaccionar a anticiparnos." },
      { vista: "fichas", titulo: "Ficha 360°", texto: "Historial, próxima compra estimada, producto sugerido y seguimiento del equipo.", decir: "La ficha reúne lo que compró, qué ofrecerle y en qué va la gestión del equipo.", ficha: top?.id },
      { vista: "calidad", titulo: "Calidad de datos", texto: "Qué filas se descartan, por qué y cómo corregirlas.", decir: "Antes de calcular, revisa los datos y explica cómo corregir lo que falla." },
      { vista: "gerencia", titulo: "Informe para Gerencia", texto: "Un resumen de una hoja con los indicadores y los clientes a contactar, listo para imprimir.", decir: "Y para Gerencia, un resumen de una sola hoja en PDF." },
    ];
  }, [datos]);
  const salirPres = useCallback(() => {
    setPres(null);
    setDestino(null);
  }, []);
  const irPaso = useCallback(
    (n) => {
      const p = pasosPres[n];
      if (!p) return;
      setPres(n);
      if (p.ficha) setSeleccion(p.ficha);
      ir(p.vista);
      setDestino(p.contactar ? { cliente: p.contactar, venc: null } : null);
      if (p.scroll) setTimeout(() => document.querySelector(p.scroll)?.scrollIntoView({ behavior: reducido() ? "auto" : "smooth", block: "center" }), 700);
    },
    [pasosPres, ir]
  );
  const presentar = async () => {
    if (!puede(rol, "presentar")) return avisar("aviso", "El modo presentación es solo para administradores");
    if (!datos) {
      if (!puedeCargar) return avisar("aviso", "Pide a un analista que cargue datos para presentar");
      await cargarEjemplo();
      // aplicarCarga lleva al Panel; el paso 0 empieza ahí
      setTimeout(() => setPres(0), 400);
      return;
    }
    irPaso(0);
  };

  // La tecla «iniciar» de los pasadores envía F5 (o Mayús+F5): en vez de recargar la página, abre el modo presentación (solo administradores).
  const presentarRef = useRef(null);
  presentarRef.current = { presentar, activo: pres !== null, admin: puede(rol, "presentar") };
  useEffect(() => {
    const f = (e) => {
      if (e.key !== "F5" || e.ctrlKey || e.metaKey || !presentarRef.current.admin) return;
      e.preventDefault();
      if (!presentarRef.current.activo) presentarRef.current.presentar();
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, []);

  const verFicha = (id) => {
    setSeleccion(id);
    ir("fichas");
  };

  // ---------- Menú ----------
  const grupos = useMemo(() => {
    const contador = { alertas: datos?.resumen.alertas, vencimientos: datos?.panel?.kpis.vencen_30 };
    const g = GRUPOS.map(([titulo, items]) => ({
      titulo,
      items: items.map(([clave, texto, icono, necesita]) => ({ clave, texto, icono, contador: contador[clave], deshabilitado: necesita && !datos })),
    }));
    if (conLogin && puede(rol, "administrarUsuarios")) g[2].items.push({ clave: "usuarios", texto: "Usuarios", icono: "usuarios" });
    return g;
  }, [datos, conLogin, rol]);

  const actual = TODAS.find((x) => x.clave === vista) ?? { texto: "Usuarios", grupo: "Datos", necesita: false };
  const sinDatos = actual.necesita && !datos && !restaurando;

  return (
    <div className={`shell ${plegado && !movil ? "plegado" : ""} ${pres !== null ? "presentando" : ""}`}>
      <Menu
        grupos={grupos}
        vista={vista}
        ir={ir}
        plegado={plegado}
        alternarPlegado={alternarPlegado}
        abierto={menuAbierto}
        cerrar={() => setMenuAbierto(false)}
        movil={movil}
        tema={tema}
        alternarTema={alternarTema}
        perfil={perfil}
        cerrarSesion={cerrarSesion}
      />

      <div className="contenido">
        <header className="barra-sup">
          {movil && (
            <button className="icono-boton" onClick={() => setMenuAbierto(true)} aria-label="Abrir menú" aria-expanded={menuAbierto} aria-controls="menu-principal">
              <Icono nombre="menu" />
            </button>
          )}
          <div className="barra-titulo">
            <p className="miga">{actual.grupo}</p>
            <h1>{actual.texto}</h1>
          </div>
          <div className="acciones">
            {datos && (
              <span className="estado-datos" title={fuente ? "Guardado en la base local de este navegador" : undefined}>
                <i className="led" /> Corte {fecha(datos.generado)}
              </span>
            )}
            {puede(rol, "presentar") && (datos || puedeCargar) && pres === null && (
              <button className="boton secundario" onClick={presentar} disabled={cargando} title="Modo presentación (se controla con el pasador). Atajo: F5">
                <Icono nombre="presentar" tam={16} /> <span className="ocultar-movil">Presentar</span>
              </button>
            )}
            {datos && (
              <button className="boton secundario" onClick={() => setBuscando(true)} title="Atajo: Ctrl+K o /">
                <Icono nombre="buscar" tam={16} /> <span className="ocultar-movil">Buscar</span> <kbd className="ocultar-movil">Ctrl K</kbd>
              </button>
            )}
            {puedeCargar && (
              <>
                <button className="boton" onClick={() => entrada.current?.click()} disabled={cargando}>
                  <Icono nombre="subir" tam={16} /> <span className="ocultar-movil">{cargando ? "Cargando…" : "Cargar"}</span>
                </button>
                <input
                  ref={entrada}
                  type="file"
                  multiple
                  hidden
                  accept=".csv,.xlsx,.json,application/json,text/csv"
                  onChange={(e) => {
                    const a = [...e.target.files];
                    e.target.value = "";
                    cargarArchivos(a);
                  }}
                />
              </>
            )}
          </div>
          {cargando && <span className="barra-progreso" aria-hidden="true" />}
        </header>

        <main key={vista} className="vista">
          {error && (
            <p className="error" role="alert">
              {error} <button className="enlace" onClick={() => setError("")}>Cerrar</button>
            </p>
          )}
          {vista !== "inicio" && fuente?.detectadas?.length > 0 && datos && (vista === "panel" || vista === "calidad") && (
            <details className="detectadas">
              <summary>Fuente ({fuente.detectadas.length}) · procesada en su navegador, no se envía a ningún servidor</summary>
              <ul>
                {fuente.detectadas.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            </details>
          )}
          {restaurando && actual.necesita && (
            <div className="restaurando" aria-busy="true" aria-label="Abriendo la base local">
              <div className="esqueleto" />
              <div className="esqueleto alto" />
            </div>
          )}
          {sinDatos && (
            <section className="vacio tarjeta">
              <h2>Aún no hay datos cargados</h2>
              <p>{puedeCargar ? "Cargue sus archivos o use los datos de ejemplo para ver esta sección." : "Su rol es de consulta. Pídale a un analista o administrador que cargue los archivos."}</p>
              <button className="boton" onClick={() => ir("inicio")}>Ir a Inicio</button>
            </section>
          )}
          {vista === "inicio" && (
            <Inicio datos={datos} fuente={fuente} historial={historial} espacio={espacio} puedeCargar={puedeCargar} cargando={cargando} cargarArchivos={cargarArchivos} cargarEjemplo={cargarEjemplo} borrar={borrarDatos} ir={ir} />
          )}
          {datos && vista === "panel" && <Panel datos={datos} irAAlertas={() => ir("alertas")} verFicha={verFicha} />}
          {datos && vista === "gerencia" && <Gerencia datos={datos} verFicha={verFicha} contactar={contactar} />}
          {datos && vista === "resumen" && <Resumen datos={datos} irAAlertas={() => ir("alertas")} />}
          {datos && vista === "fichas" && <Fichas seg={seg} contactar={contactar} datos={datos} seleccion={seleccion} setSeleccion={setSeleccion} chatUrl={config.chatUrl} log={log} favs={favs} alternarFav={alternarFav} />}
          {datos && vista === "clientes" && <TablaClientes seg={seg} contactar={contactar} datos={datos} verFicha={verFicha} puedeExportar={puede(rol, "exportar")} favs={favs} alternarFav={alternarFav} />}
          {datos && vista === "alertas" && <Alertas seg={seg} contactar={contactar} datos={datos} verFicha={verFicha} puedeExportar={puede(rol, "exportar")} favs={favs} alternarFav={alternarFav} />}
          {datos && vista === "vencimientos" && <Vencimientos contactar={contactar} datos={datos} verFicha={verFicha} puedeExportar={puede(rol, "exportar")} />}
          {datos && vista === "calidad" && <Calidad calidad={datos.calidad} />}
          {vista === "configuracion" && <Configuracion parametros={parametros} tablas={tablas} aplicar={aplicarParametros} puedeEditar={puedeCargar} />}
          {vista === "registro" && <Registro logs={logs} limpiar={() => setLogs([])} />}
          {vista === "usuarios" && (conLogin && puede(rol, "administrarUsuarios") ? <Usuarios log={log} /> : <p className="vacio">Esta sección es solo para administradores con inicio de sesión.</p>)}
        </main>
      </div>

      <div className="avisos" aria-live="polite">
        {avisos.map((a) => (
          <p key={a.id} className={`aviso ${a.tipo}`}>
            <Icono nombre={a.tipo === "ok" ? "ok" : "info"} tam={18} /> {a.texto}
          </p>
        ))}
      </div>
      <Contactar seg={seg} destino={destino} cerrar={() => setDestino(null)} sinFondo={pres !== null} avisar={avisar} />
      {pres !== null && datos && puede(rol, "presentar") && <Presentacion pasos={pasosPres} paso={pres} setPaso={irPaso} salir={salirPres} />}
      {datos && <Buscador abierto={buscando} cerrar={() => setBuscando(false)} clientes={datos.clientes} elegir={verFicha} />}
    </div>
  );
}

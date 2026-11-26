import { useEffect, useRef } from "react";
import Icono from "./Icono.jsx";

// Menú lateral agrupado por módulos. En computador se puede plegar (solo íconos); en celular es un cajón
// que se abre con el botón de hamburguesa y se cierra al elegir una sección, con Esc o tocando afuera.
export default function Menu({ grupos, vista, ir, plegado, alternarPlegado, abierto, cerrar, movil, tema, alternarTema, perfil, cerrarSesion }) {
  const ref = useRef(null);

  useEffect(() => {
    if (!abierto) return;
    const f = (e) => e.key === "Escape" && cerrar();
    window.addEventListener("keydown", f);
    ref.current?.querySelector("[aria-current='page'], button")?.focus();
    return () => window.removeEventListener("keydown", f);
  }, [abierto, cerrar]);

  const compacto = plegado && !movil;
  const iniciales = (perfil?.nombre ?? "Apex").split(/\s+/).slice(0, 2).map((p) => p[0]).join("").toUpperCase();

  return (
    <>
      {movil && <div className={`velo ${abierto ? "visible" : ""}`} onClick={cerrar} aria-hidden="true" />}
      <aside
        ref={ref}
        id="menu-principal"
        className={`menu ${compacto ? "plegado" : ""} ${abierto ? "abierto" : ""}`}
        aria-label="Menú principal"
        inert={movil && !abierto ? "" : undefined}
      >
        <div className="menu-marca">
          <span className="logo" aria-hidden="true">360°</span>
          <span className="menu-texto">
            <strong>Ficha 360°</strong>
            <small>Green Services · Apex</small>
          </span>
          {movil ? (
            <button className="icono-boton" onClick={cerrar} aria-label="Cerrar menú">
              <Icono nombre="cerrar" />
            </button>
          ) : (
            <button className="icono-boton plegar" onClick={alternarPlegado} aria-label={plegado ? "Expandir menú" : "Plegar menú"} aria-expanded={!plegado} aria-controls="menu-principal">
              <Icono nombre="plegar" />
            </button>
          )}
        </div>

        <nav className="menu-nav">
          {grupos.map((g) => (
            <div key={g.titulo} className="menu-grupo">
              <p className="menu-titulo">{g.titulo}</p>
              <ul>
                {g.items.map((it, i) => (
                  <li key={it.clave} style={{ "--k": i }}>
                    <button
                      onClick={() => ir(it.clave)}
                      aria-current={vista === it.clave ? "page" : undefined}
                      title={compacto ? it.texto : undefined}
                      disabled={it.deshabilitado}
                    >
                      <Icono nombre={it.icono} />
                      <span className="menu-texto">{it.texto}</span>
                      {it.contador > 0 && <span className="contador">{it.contador}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className="menu-pie">
          <button className="menu-accion" onClick={alternarTema} aria-pressed={tema === "dark"} title={compacto ? "Cambiar tema" : undefined}>
            <svg className="icono tema-icono" viewBox="0 0 24 24" aria-hidden="true">
              <g className="sol"><circle cx="12" cy="12" r="4.2" /><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" /></g>
              <path className="luna" d="M20.5 14.2A8.6 8.6 0 0 1 9.8 3.5a8.6 8.6 0 1 0 10.7 10.7z" />
            </svg>
            <span className="menu-texto">{tema === "dark" ? "Modo claro" : "Modo oscuro"}</span>
          </button>
          <div className="usuario">
            <span className="avatar naranja">{iniciales}</span>
            <span className="menu-texto quien">
              <strong>{perfil?.nombre ?? "Modo local"}</strong>
              <small>{perfil?.correo ?? "Sin inicio de sesión"}</small>
            </span>
            {cerrarSesion && (
              <button className="icono-boton" onClick={cerrarSesion} aria-label="Cerrar sesión" title="Cerrar sesión">
                <Icono nombre="salir" />
              </button>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}

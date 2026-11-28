import { createContext, useContext, useEffect, useState } from "react";
import { iniciarFirebase, escucharSesion, leerPerfil, salir } from "./firebase.js";
import Login from "./Login.jsx";

const Ctx = createContext({ rol: "admin", perfil: null, cerrarSesion: null, conLogin: false });
export const useSesion = () => useContext(Ctx);

// Permisos por rol. El control real de datos está en firestore.rules; esto ordena la interfaz.
export const PUEDE = {
  cargarArchivos: ["admin", "analista"],
  exportar: ["admin", "analista"],
  administrarUsuarios: ["admin"],
  seguimiento: ["admin", "analista"],
  presentar: ["admin"], // modo presentación (demo): solo administradores
};
export const puede = (rol, accion) => PUEDE[accion]?.includes(rol) ?? false;

export default function Sesion({ children }) {
  const [estado, setEstado] = useState("cargando"); // cargando | sin-login | login | sin-acceso | ok
  const [perfil, setPerfil] = useState(null);

  useEffect(() => {
    let baja = () => {};
    fetch(`${import.meta.env.BASE_URL}config.json`)
      .then((r) => (r.ok ? r.json() : {}))
      .catch(() => ({}))
      .then((c) => {
        if (!iniciarFirebase(c.firebase)) return setEstado("sin-login");
        baja = escucharSesion(async (u) => {
          if (!u) {
            setPerfil(null);
            return setEstado("login");
          }
          try {
            const p = await leerPerfil(u.uid);
            if (p && p.activo && p.rol) {
              setPerfil({ uid: u.uid, ...p });
              setEstado("ok");
            } else setEstado("sin-acceso");
          } catch {
            setEstado("sin-acceso");
          }
        });
      });
    return () => baja();
  }, []);

  if (estado === "cargando") return <p className="centrado">Cargando…</p>;
  if (estado === "login") return <Login />;
  if (estado === "sin-acceso")
    return (
      <div className="login">
        <h1>Sin acceso</h1>
        <p>Tu cuenta no está activa o no tiene un rol asignado. Pídele al administrador que la habilite.</p>
        <button className="boton" onClick={salir}>Salir</button>
      </div>
    );
  const valor =
    estado === "sin-login"
      ? { rol: "admin", perfil: null, cerrarSesion: null, conLogin: false }
      : { rol: perfil.rol, perfil, cerrarSesion: salir, conLogin: true };
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

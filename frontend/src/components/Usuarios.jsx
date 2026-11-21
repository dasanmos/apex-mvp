import { useEffect, useState } from "react";
import { ROLES, escucharUsuarios, crearUsuario, cambiarRol, cambiarActivo } from "../auth/firebase.js";
import { useSesion } from "../auth/Sesion.jsx";

const vacio = { nombre: "", correo: "", clave: "", rol: "lector" };

export default function Usuarios() {
  const { perfil } = useSesion();
  const [lista, setLista] = useState([]);
  const [f, setF] = useState(vacio);
  const [msg, setMsg] = useState({ tipo: "", texto: "" });
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => escucharUsuarios((l) => setLista(l.sort((a, b) => a.nombre.localeCompare(b.nombre))), (e) => setMsg({ tipo: "error", texto: e.message })), []);

  const crear = async (e) => {
    e.preventDefault();
    setOcupado(true);
    setMsg({ tipo: "", texto: "" });
    try {
      await crearUsuario({ ...f, nombre: f.nombre.trim(), correo: f.correo.trim() });
      setF(vacio);
      setMsg({ tipo: "ok", texto: `Usuario creado. Le enviamos un correo a ${f.correo} para que elija su contraseña.` });
    } catch (err) {
      const t = err.code === "auth/email-already-in-use" ? "Ese correo ya tiene una cuenta." : err.code === "auth/weak-password" ? "La contraseña temporal debe tener al menos 6 caracteres." : err.message;
      setMsg({ tipo: "error", texto: t });
    } finally {
      setOcupado(false);
    }
  };

  const accion = (fn) => async (...a) => {
    try {
      await fn(...a);
    } catch (err) {
      setMsg({ tipo: "error", texto: err.message });
    }
  };

  return (
    <section>
      <h2>Usuarios y roles</h2>
      <p className="suave">
        Administrador: todo, incluido este panel. Analista: carga archivos y exporta. Lector: solo consulta.
      </p>

      <form className="form-usuario" onSubmit={crear}>
        <h3>Agregar usuario</h3>
        <label>Nombre<input value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} required /></label>
        <label>Correo<input type="email" value={f.correo} onChange={(e) => setF({ ...f, correo: e.target.value })} required /></label>
        <label>Contraseña temporal<input type="text" minLength={6} value={f.clave} onChange={(e) => setF({ ...f, clave: e.target.value })} required /></label>
        <label>
          Rol
          <select value={f.rol} onChange={(e) => setF({ ...f, rol: e.target.value })}>
            {Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <button className="boton" disabled={ocupado}>{ocupado ? "Creando…" : "Crear usuario"}</button>
      </form>
      {msg.texto && <p className={msg.tipo === "error" ? "error" : "nota"} role="status">{msg.texto}</p>}

      <div className="tabla-scroll">
        <table>
          <thead><tr><th>Nombre</th><th>Correo</th><th>Rol</th><th>Estado</th></tr></thead>
          <tbody>
            {lista.map((u) => {
              const yo = u.uid === perfil?.uid;
              return (
                <tr key={u.uid}>
                  <td>{u.nombre}{yo && " (tú)"}</td>
                  <td>{u.correo}</td>
                  <td>
                    <select value={u.rol} disabled={yo} onChange={(e) => accion(cambiarRol)(u.uid, e.target.value)} aria-label={`Rol de ${u.nombre}`}>
                      {Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                  </td>
                  <td>
                    <button className="enlace" disabled={yo} onClick={() => accion(cambiarActivo)(u.uid, !u.activo)}>
                      {u.activo ? "Activo · desactivar" : "Inactivo · activar"}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

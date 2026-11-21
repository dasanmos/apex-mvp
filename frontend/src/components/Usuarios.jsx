import { useEffect, useRef, useState } from "react";
import { ROLES, escucharUsuarios, crearUsuario, editarUsuario, eliminarPerfil, restablecerClave } from "../auth/firebase.js";
import { useSesion } from "../auth/Sesion.jsx";

const vacio = { nombre: "", correo: "", clave: "", rol: "lector" };

const textoError = (err) =>
  ({
    "auth/email-already-in-use":
      "Ese correo ya tiene una cuenta. Si eliminaste a esta persona antes, borra también su cuenta en Firebase → Authentication → Users y vuelve a crearla.",
    "auth/weak-password": "La contraseña temporal debe tener al menos 6 caracteres.",
    "auth/too-many-requests": "Demasiados intentos seguidos. Espera unos minutos e inténtalo de nuevo.",
    "auth/user-not-found": "Ese correo no tiene cuenta en Firebase Authentication.",
    "permission-denied": "No tienes permiso para este cambio: se requiere un administrador activo.",
  })[err.code] ?? err.message;

export default function Usuarios({ log = () => {} }) {
  const { perfil } = useSesion();
  const [lista, setLista] = useState([]);
  const [f, setF] = useState(vacio);
  const [msg, setMsg] = useState({ tipo: "", texto: "" });
  const [ocupado, setOcupado] = useState(false);
  const [editando, setEditando] = useState(null); // usuario que se está editando
  const [ed, setEd] = useState({ nombre: "", rol: "lector", activo: true });
  const [errEd, setErrEd] = useState("");
  const [confirmando, setConfirmando] = useState(null); // uid pendiente de confirmar la eliminación
  const [trabajando, setTrabajando] = useState(null); // uid con una acción en curso
  const dialogo = useRef(null);

  useEffect(() => escucharUsuarios((l) => setLista(l.sort((a, b) => a.nombre.localeCompare(b.nombre))), (e) => setMsg({ tipo: "error", texto: textoError(e) })), []);

  // <dialog> nativo para editar: maneja foco, tecla Escape y bloqueo del fondo.
  useEffect(() => {
    const d = dialogo.current;
    if (!d) return;
    if (editando && !d.open) d.showModal();
    if (!editando && d.open) d.close();
  }, [editando]);

  const crear = async (e) => {
    e.preventDefault();
    setOcupado(true);
    setMsg({ tipo: "", texto: "" });
    try {
      await crearUsuario({ ...f, nombre: f.nombre.trim(), correo: f.correo.trim() });
      log("info", `Usuario «${f.nombre.trim()}» creado con rol ${ROLES[f.rol]}`);
      setF(vacio);
      setMsg({ tipo: "ok", texto: `Usuario creado. Le enviamos un correo a ${f.correo} para que elija su contraseña.` });
    } catch (err) {
      log("error", `No se pudo crear el usuario: ${textoError(err)}`);
      setMsg({ tipo: "error", texto: textoError(err) });
    } finally {
      setOcupado(false);
    }
  };

  const abrirEditar = (u) => {
    setEd({ nombre: u.nombre, rol: u.rol, activo: !!u.activo });
    setErrEd("");
    setMsg({ tipo: "", texto: "" });
    setConfirmando(null);
    setEditando(u);
  };

  const guardar = async (e) => {
    e.preventDefault();
    setOcupado(true);
    setErrEd("");
    const nombre = ed.nombre.trim();
    try {
      await editarUsuario(editando.uid, { nombre, rol: ed.rol, activo: ed.activo });
      log("info", `Usuario «${nombre}» actualizado: rol ${ROLES[ed.rol]}, ${ed.activo ? "activo" : "inactivo"}`);
      setMsg({ tipo: "ok", texto: `Cambios guardados para ${nombre}.` });
      setEditando(null);
    } catch (err) {
      log("error", `No se pudo actualizar a «${nombre}»: ${textoError(err)}`);
      setErrEd(textoError(err));
    } finally {
      setOcupado(false);
    }
  };

  const reset = async (u) => {
    setTrabajando(u.uid);
    setMsg({ tipo: "", texto: "" });
    try {
      await restablecerClave(u.correo);
      log("info", `Correo de restablecimiento de contraseña enviado a «${u.nombre}»`);
      setMsg({ tipo: "ok", texto: `Enviamos a ${u.correo} un correo para restablecer su contraseña. Si no le llega, que revise la carpeta de spam.` });
    } catch (err) {
      log("error", `No se pudo enviar el restablecimiento a «${u.nombre}»: ${textoError(err)}`);
      setMsg({ tipo: "error", texto: textoError(err) });
    } finally {
      setTrabajando(null);
    }
  };

  const eliminar = async (u) => {
    setTrabajando(u.uid);
    setMsg({ tipo: "", texto: "" });
    try {
      await eliminarPerfil(u.uid);
      log("aviso", `Acceso de «${u.nombre}» eliminado`);
      setMsg({
        tipo: "ok",
        texto: `Se eliminó el acceso de ${u.nombre} a la app. Su cuenta sigue existiendo en Firebase → Authentication; bórrala allí si quieres liberar el correo.`,
      });
    } catch (err) {
      log("error", `No se pudo eliminar a «${u.nombre}»: ${textoError(err)}`);
      setMsg({ tipo: "error", texto: textoError(err) });
    } finally {
      setTrabajando(null);
      setConfirmando(null);
    }
  };

  const yoEditando = editando && editando.uid === perfil?.uid;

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
          <caption className="solo-lectores">Usuarios de la aplicación</caption>
          <thead><tr><th>Nombre</th><th>Correo</th><th>Rol</th><th>Estado</th><th>Acciones</th></tr></thead>
          <tbody>
            {lista.map((u) => {
              const yo = u.uid === perfil?.uid;
              const enCurso = trabajando === u.uid;
              return (
                <tr key={u.uid}>
                  <td>{u.nombre}{yo && " (tú)"}</td>
                  <td>{u.correo}</td>
                  <td><span className="insignia neutro">{ROLES[u.rol] ?? u.rol}</span></td>
                  <td>
                    <span className={`insignia ${u.activo ? "estado-activo" : "estado-inactivo"}`}>{u.activo ? "Activo" : "Inactivo"}</span>
                  </td>
                  <td>
                    <div className="acciones-fila">
                      {confirmando === u.uid ? (
                        <>
                          <span className="nota">¿Eliminar a {u.nombre}?</span>
                          <button className="boton peligro" disabled={enCurso} onClick={() => eliminar(u)}>
                            {enCurso ? "Eliminando…" : "Sí, eliminar"}
                          </button>
                          <button className="boton secundario" onClick={() => setConfirmando(null)}>Cancelar</button>
                        </>
                      ) : (
                        <>
                          <button className="boton secundario" onClick={() => abrirEditar(u)} aria-label={`Editar a ${u.nombre}`}>Editar</button>
                          <button className="boton secundario" disabled={enCurso} onClick={() => reset(u)} aria-label={`Restablecer la contraseña de ${u.nombre}`}>
                            {enCurso ? "Enviando…" : "Restablecer clave"}
                          </button>
                          <button
                            className="boton secundario texto-peligro"
                            disabled={yo}
                            title={yo ? "No puedes eliminar tu propio usuario" : undefined}
                            onClick={() => setConfirmando(u.uid)}
                            aria-label={`Eliminar a ${u.nombre}`}
                          >
                            Eliminar
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
            {!lista.length && <tr><td colSpan={5} className="vacio">Todavía no hay usuarios.</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="nota">
        Eliminar quita el acceso a la app. La cuenta de Firebase sigue en Authentication hasta que la borres allí. El correo no se puede cambiar desde aquí: elimina el acceso y crea el usuario de nuevo.
      </p>

      <dialog
        ref={dialogo}
        className="modal"
        aria-label={editando ? `Editar a ${editando.nombre}` : "Editar usuario"}
        onClose={() => setEditando(null)}
        onClick={(e) => e.target === dialogo.current && dialogo.current.close()}
      >
        {editando && (
          <form className="modal-cuerpo" onSubmit={guardar}>
            <h3>Editar usuario</h3>
            <label>Nombre<input value={ed.nombre} onChange={(e) => setEd({ ...ed, nombre: e.target.value })} required /></label>
            <label>
              Correo
              <input value={editando.correo} readOnly aria-describedby="nota-correo" />
              <span id="nota-correo" className="nota">El correo no se puede cambiar desde aquí.</span>
            </label>
            <label>
              Rol
              <select value={ed.rol} disabled={yoEditando} onChange={(e) => setEd({ ...ed, rol: e.target.value })}>
                {Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            <label className="casilla">
              <input type="checkbox" checked={ed.activo} disabled={yoEditando} onChange={(e) => setEd({ ...ed, activo: e.target.checked })} />
              Cuenta activa (puede entrar a la app)
            </label>
            {yoEditando && <p className="nota">No puedes cambiar tu propio rol ni desactivarte.</p>}
            {errEd && <p className="error" role="alert">{errEd}</p>}
            <div className="acciones-fila">
              <button className="boton" disabled={ocupado}>{ocupado ? "Guardando…" : "Guardar cambios"}</button>
              <button type="button" className="boton secundario" onClick={() => dialogo.current.close()}>Cancelar</button>
            </div>
          </form>
        )}
      </dialog>
    </section>
  );
}

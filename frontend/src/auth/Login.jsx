import { useState } from "react";
import { entrar, recuperarClave } from "./firebase.js";

const MENSAJES = {
  "auth/invalid-credential": "Correo o contraseña incorrectos.",
  "auth/invalid-email": "El correo no es válido.",
  "auth/too-many-requests": "Demasiados intentos. Espera unos minutos.",
  "auth/network-request-failed": "Sin conexión a internet.",
};

export default function Login() {
  const [correo, setCorreo] = useState("");
  const [clave, setClave] = useState("");
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const [ocupado, setOcupado] = useState(false);

  const enviar = async (e) => {
    e.preventDefault();
    setError("");
    setAviso("");
    setOcupado(true);
    try {
      await entrar(correo.trim(), clave);
    } catch (err) {
      setError(MENSAJES[err.code] ?? "No se pudo iniciar sesión.");
    } finally {
      setOcupado(false);
    }
  };

  const olvide = async () => {
    setError("");
    if (!correo.trim()) return setError("Escribe tu correo y vuelve a tocar «Olvidé mi contraseña».");
    try {
      await recuperarClave(correo.trim());
    } catch {
      /* no revelamos si el correo existe */
    }
    setAviso("Si el correo está registrado, te enviamos un enlace para cambiar la contraseña.");
  };

  return (
    <form className="login" onSubmit={enviar}>
      <h1>Ficha 360° de clientes</h1>
      <p className="sub">Green Services and Solutions · Equipo Apex</p>
      <label>
        Correo
        <input type="email" autoComplete="username" value={correo} onChange={(e) => setCorreo(e.target.value)} required />
      </label>
      <label>
        Contraseña
        <input type="password" autoComplete="current-password" value={clave} onChange={(e) => setClave(e.target.value)} required />
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      {aviso && <p className="nota" role="status">{aviso}</p>}
      <button className="boton" disabled={ocupado}>{ocupado ? "Entrando…" : "Entrar"}</button>
      <button type="button" className="enlace" onClick={olvide}>Olvidé mi contraseña</button>
    </form>
  );
}

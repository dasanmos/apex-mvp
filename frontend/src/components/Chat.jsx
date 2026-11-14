import { useState } from "react";
import { SUGERENCIAS, respuestaLocal } from "../chatLocal.js";

// Con chatUrl: pregunta a la IA (AWS Lambda + OpenRouter). Sin chatUrl: responde por reglas, en el navegador.
export default function Chat({ ficha, chatUrl }) {
  const [pregunta, setPregunta] = useState("");
  const [mensajes, setMensajes] = useState([]);
  const [enviando, setEnviando] = useState(false);

  const agregar = (rol, texto) => setMensajes((m) => [...m, { rol, texto }]);

  const preguntar = async (texto) => {
    const q = texto.trim();
    if (!q || enviando) return;
    agregar("yo", q);
    setPregunta("");
    if (!chatUrl) {
      agregar("bot", respuestaLocal(ficha, q));
      return;
    }
    setEnviando(true);
    const { compras, ...resto } = ficha;
    try {
      const r = await fetch(chatUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pregunta: q, contexto: { ...resto, compras: compras.slice(-8) } }),
      });
      if (!r.ok) throw new Error(String(r.status));
      agregar("bot", (await r.json()).respuesta);
    } catch {
      agregar("bot", "No pude conectar con la IA. Respuesta por reglas: " + respuestaLocal(ficha, q));
    }
    setEnviando(false);
  };

  return (
    <section className="chat">
      <h3>Preguntar sobre {ficha.nombre}</h3>
      <p className="nota">
        {chatUrl
          ? "Asistente con IA (AWS y OpenRouter). Solo usa datos de prueba."
          : "Modo sin conexión: responde por reglas en tu navegador y no envía datos a ningún servicio."}
      </p>
      <div className="sugerencias">
        {SUGERENCIAS.map((s) => (
          <button key={s} className="boton secundario" onClick={() => preguntar(s)} disabled={enviando}>
            {s}
          </button>
        ))}
      </div>
      <div className="mensajes" aria-live="polite">
        {mensajes.map((m, i) => (
          <p key={i} className={`burbuja ${m.rol}`}>
            {m.texto}
          </p>
        ))}
        {enviando && <p className="burbuja bot suave">Consultando…</p>}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); preguntar(pregunta); }} className="fila-chat">
        <input value={pregunta} onChange={(e) => setPregunta(e.target.value)} placeholder="Escribe tu pregunta" aria-label="Pregunta" />
        <button className="boton" disabled={enviando}>Preguntar</button>
      </form>
    </section>
  );
}

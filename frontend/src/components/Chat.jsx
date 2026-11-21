import { useState } from "react";
import { SUGERENCIAS, respuestaLocal } from "../chatLocal.js";

// Con chatUrl: pregunta a la IA (AWS Lambda + OpenRouter). Sin chatUrl: responde por reglas, en el navegador.
export default function Chat({ ficha, chatUrl, log = () => {} }) {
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
      log("info", `Pregunta sobre ${ficha.id} respondida por reglas (${q.length} caracteres)`);
      agregar("bot", respuestaLocal(ficha, q));
      return;
    }
    setEnviando(true);
    log("info", `Pregunta sobre ${ficha.id} enviada a la IA (${q.length} caracteres)`);
    const inicio = performance.now();
    const { compras, ...resto } = ficha;
    try {
      const r = await fetch(chatUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pregunta: q, contexto: { ...resto, compras: compras.slice(-8) } }),
      });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      agregar("bot", (await r.json()).respuesta);
      log("info", `Respuesta de la IA recibida en ${Math.round(performance.now() - inicio)} ms`);
    } catch (e) {
      log("error", `Falló la IA (${e.message}); se usó la respuesta por reglas`);
      agregar("bot", "No pude conectar con la IA. Respuesta por reglas: " + respuestaLocal(ficha, q));
    }
    setEnviando(false);
  };

  return (
    <section className="chat">
      <h3>Pregúntale a la ficha</h3>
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
        <input value={pregunta} onChange={(e) => setPregunta(e.target.value)} placeholder="Escribe tu pregunta…" aria-label={`Pregunta sobre ${ficha.nombre}`} />
        <button className="boton" disabled={enviando}>Enviar</button>
      </form>
    </section>
  );
}

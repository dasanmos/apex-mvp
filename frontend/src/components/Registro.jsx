import { useState } from "react";

const NIVELES = ["Todos", "info", "aviso", "error"];
const hora = (d) => d.toLocaleTimeString("es-CO", { hour12: false });

// Panel de logs de la sesión. Solo guarda eventos (qué pasó y cuándo), nunca el texto de las preguntas ni datos de clientes.
export default function Registro({ logs, limpiar }) {
  const [nivel, setNivel] = useState("Todos");
  const visibles = logs.filter((l) => nivel === "Todos" || l.nivel === nivel);

  const descargar = () => {
    const texto = logs.map((l) => `${l.t.toISOString()} [${l.nivel}] ${l.mensaje}`).join("\n");
    const url = URL.createObjectURL(new Blob([texto], { type: "text/plain" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "registro-ficha360.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section>
      <div className="fila-titulo">
        <h2>Registro de actividad</h2>
        <div className="marcas">
          <label className="campo filtro-nivel">
            Nivel
            <select value={nivel} onChange={(e) => setNivel(e.target.value)}>
              {NIVELES.map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
          <button className="boton secundario" onClick={descargar} disabled={!logs.length}>Descargar .txt</button>
          <button className="boton secundario" onClick={limpiar} disabled={!logs.length}>Limpiar</button>
        </div>
      </div>
      <p className="nota">
        Eventos de esta sesión (máximo 500). Al cargar archivos registra nombres, tamaños, columnas y conteos, pero nunca el contenido de las celdas ni el texto de las preguntas. Se borra al recargar la página.
      </p>
      {visibles.length ? (
        <div className="tabla-scroll">
          <table>
            <caption className="solo-lectores">Registro de actividad</caption>
            <thead>
              <tr><th>Hora</th><th>Nivel</th><th>Evento</th></tr>
            </thead>
            <tbody>
              {[...visibles].reverse().map((l, i) => (
                <tr key={i}>
                  <td>{hora(l.t)}</td>
                  <td><span className={`insignia nivel-${l.nivel}`}>{l.nivel}</span></td>
                  <td className="celda-ancha">{l.mensaje}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="vacio">Todavía no hay eventos con este filtro.</p>
      )}
    </section>
  );
}

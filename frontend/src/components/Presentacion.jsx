import { useEffect, useRef, useState } from "react";

// Barra del modo presentación: recorre las pantallas clave sola, con pausa, anterior/siguiente y salir (Esc).
export default function Presentacion({ pasos, paso, setPaso, salir }) {
  const [pausa, setPausa] = useState(false);
  const [t, setT] = useState(0); // ms transcurridos en el paso
  const actual = pasos[paso];
  const ultimo = paso === pasos.length - 1;
  const reloj = useRef(null);

  useEffect(() => setT(0), [paso]);
  useEffect(() => {
    if (pausa) return;
    reloj.current = setInterval(() => setT((x) => x + 100), 100);
    return () => clearInterval(reloj.current);
  }, [pausa, paso]);
  useEffect(() => {
    if (t >= actual.ms) (ultimo ? salir() : setPaso(paso + 1));
  }, [t, actual.ms, ultimo, paso, setPaso, salir]);
  useEffect(() => {
    const f = (e) => {
      if (e.key === "Escape") salir();
      else if (e.key === "ArrowRight") setPaso(Math.min(paso + 1, pasos.length - 1));
      else if (e.key === "ArrowLeft") setPaso(Math.max(paso - 1, 0));
      else if (e.key === " " && !/^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(document.activeElement?.tagName)) (e.preventDefault(), setPausa((p) => !p));
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [paso, pasos.length, setPaso, salir]);

  return (
    <aside className="presentacion" role="region" aria-label="Modo presentación" aria-live="polite">
      <div className="pres-progreso" aria-hidden="true"><span style={{ width: `${Math.min(100, (t / actual.ms) * 100)}%` }} /></div>
      <div className="pres-cuerpo">
        <p className="pres-paso">{paso + 1} / {pasos.length}</p>
        <div className="pres-texto">
          <b>{actual.titulo}</b>
          <span>{actual.texto}</span>
        </div>
        <div className="pres-botones">
          <button className="boton secundario" onClick={() => setPaso(Math.max(paso - 1, 0))} disabled={paso === 0} aria-label="Paso anterior">←</button>
          <button className="boton secundario" onClick={() => setPausa((p) => !p)}>{pausa ? "Seguir" : "Pausa"}</button>
          <button className="boton secundario" onClick={() => (ultimo ? salir() : setPaso(paso + 1))} aria-label="Paso siguiente">→</button>
          <button className="boton" onClick={salir}>Salir (Esc)</button>
        </div>
      </div>
    </aside>
  );
}

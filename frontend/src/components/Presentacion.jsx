import { useEffect, useState } from "react";

// Barra del modo presentación, sin tiempos: tú decides cuándo avanzar.
// Teclas: → Enter Espacio (siguiente) · ← (anterior) · G (mostrar u ocultar el guion) · Esc (salir).
export default function Presentacion({ pasos, paso, setPaso, salir }) {
  const [guion, setGuion] = useState(true);
  const actual = pasos[paso];
  const ultimo = paso === pasos.length - 1;
  const siguiente = () => (ultimo ? salir() : setPaso(paso + 1));
  const anterior = () => setPaso(Math.max(paso - 1, 0));

  useEffect(() => {
    const f = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const enCampo = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName);
      if (e.key === "Escape") return salir();
      if (enCampo) return;
      if (["ArrowRight", "PageDown", "Enter"].includes(e.key) || (e.key === " " && document.activeElement?.tagName !== "BUTTON")) (e.preventDefault(), siguiente());
      else if (["ArrowLeft", "PageUp"].includes(e.key)) (e.preventDefault(), anterior());
      else if (e.key === "g" || e.key === "G") setGuion((g) => !g);
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  });

  return (
    <aside className="presentacion" role="region" aria-label="Modo presentación" aria-live="polite">
      <div className="pres-cuerpo">
        <ol className="pres-puntos" aria-label="Pasos">
          {pasos.map((p, i) => (
            <li key={p.titulo}>
              <button className={i === paso ? "on" : i < paso ? "hecho" : ""} onClick={() => setPaso(i)} aria-label={`Paso ${i + 1}: ${p.titulo}`} aria-current={i === paso ? "step" : undefined} title={p.titulo} />
            </li>
          ))}
        </ol>
        <div className="pres-texto">
          <b>{paso + 1}. {actual.titulo}</b>
          <span>{actual.texto}</span>
          {guion && actual.decir && <em className="pres-decir">Di: “{actual.decir}”</em>}
        </div>
        <div className="pres-botones">
          <button className="boton secundario" onClick={anterior} disabled={paso === 0} aria-label="Paso anterior">←</button>
          <button className="boton" onClick={siguiente}>{ultimo ? "Terminar" : "Siguiente →"}</button>
          <button className="boton secundario" onClick={() => setGuion((g) => !g)} aria-pressed={guion} title="Tecla G">Guion</button>
          <button className="boton secundario" onClick={salir}>Salir</button>
        </div>
      </div>
    </aside>
  );
}

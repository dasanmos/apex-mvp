import { useEffect, useRef, useState } from "react";

const SIGUIENTE = ["PageDown", "ArrowRight", "ArrowDown", "Enter", " "];
const ANTERIOR = ["PageUp", "ArrowLeft", "ArrowUp"];
const NEGRO = [".", "b", "B"]; // la tecla de «pantalla negra» de casi todos los pasadores

// Barra del modo presentación, sin tiempos, pensada para un pasador de diapositivas Bluetooth.
// El pasador se comporta como un teclado: Av Pág / Re Pág (o flechas) avanzan y retroceden; «.» pone la pantalla en negro;
// Esc sale. Las teclas se leen en la fase de captura para que funcionen aunque el foco esté en un botón.
export default function Presentacion({ pasos, paso, setPaso, salir }) {
  const [guion, setGuion] = useState(true);
  const [negro, setNegro] = useState(false);
  const actual = pasos[paso];
  const ultimo = paso === pasos.length - 1;
  const ref = useRef({});
  ref.current = { paso, ultimo, setPaso, salir };

  // El foco no debe quedarse en un botón o campo del paso anterior: así el pasador siempre llega a esta barra.
  useEffect(() => {
    const t = setTimeout(() => {
      const el = document.activeElement;
      if (el && el !== document.body && !el.closest?.(".presentacion")) el.blur?.();
    }, 150);
    return () => clearTimeout(t);
  }, [paso]);

  useEffect(() => {
    const f = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const { paso: p, ultimo: u, setPaso: ir, salir: fin } = ref.current;
      const el = document.activeElement;
      const escribiendo = el && (el.tagName === "TEXTAREA" || (el.tagName === "INPUT" && !["button", "checkbox", "radio"].includes(el.type)) || el.tagName === "SELECT");
      const k = e.key;
      const parar = () => (e.preventDefault(), e.stopPropagation());
      if (k === "Escape") return negro ? (parar(), setNegro(false)) : (parar(), fin());
      if (NEGRO.includes(k) && !escribiendo) return parar(), setNegro((n) => !n);
      if (negro) return parar(), setNegro(false); // cualquier tecla del pasador vuelve de la pantalla negra
      // Av Pág y Re Pág (las teclas nativas de los pasadores) funcionan siempre; el resto, solo si no se está escribiendo.
      const nativa = k === "PageDown" || k === "PageUp";
      if (escribiendo && !nativa) return;
      if (SIGUIENTE.includes(k)) (parar(), u ? fin() : ir(p + 1));
      else if (ANTERIOR.includes(k)) (parar(), ir(Math.max(p - 1, 0)));
      else if (k === "g" || k === "G") (parar(), setGuion((g) => !g));
    };
    window.addEventListener("keydown", f, true);
    return () => window.removeEventListener("keydown", f, true);
  }, [negro]);

  const siguiente = () => (ultimo ? salir() : setPaso(paso + 1));
  const anterior = () => setPaso(Math.max(paso - 1, 0));

  return (
    <>
      {negro && <div className="pres-negro" onClick={() => setNegro(false)} role="presentation" />}
      <aside className="presentacion" role="region" aria-label="Modo presentación" aria-live="polite">
        <div className="pres-cuerpo">
          <ol className="pres-puntos" aria-label="Pasos">
            {pasos.map((p, i) => (
              <li key={p.titulo}>
                <button className={i === paso ? "on" : i < paso ? "hecho" : ""} onClick={() => setPaso(i)} aria-label={`Paso ${i + 1}: ${p.titulo}`} aria-current={i === paso ? "step" : undefined} title={p.titulo} tabIndex={-1} />
              </li>
            ))}
          </ol>
          <div className="pres-texto">
            <b>{paso + 1}. {actual.titulo}</b>
            <span>{actual.texto}</span>
            {guion && actual.decir && <em className="pres-decir">Di: “{actual.decir}”</em>}
          </div>
          <div className="pres-botones">
            <button className="boton secundario" onClick={anterior} disabled={paso === 0} aria-label="Paso anterior" tabIndex={-1}>←</button>
            <button className="boton" onClick={siguiente} tabIndex={-1}>{ultimo ? "Terminar" : "Siguiente →"}</button>
            <button className="boton secundario" onClick={() => setGuion((g) => !g)} aria-pressed={guion} title="Tecla G" tabIndex={-1}>Guion</button>
            <button className="boton secundario" onClick={salir} tabIndex={-1}>Salir</button>
          </div>
        </div>
        <p className="pres-ayuda">Pasador: Av Pág / Re Pág o flechas · «.» pantalla negra · Esc sale · G guion</p>
      </aside>
    </>
  );
}

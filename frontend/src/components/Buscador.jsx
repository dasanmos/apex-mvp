import { useEffect, useMemo, useRef, useState } from "react";

// Búsqueda rápida (Ctrl+K o «/»): salta a la ficha de cualquier cliente sin cambiar de pestaña.
export default function Buscador({ abierto, cerrar, clientes, elegir }) {
  const [q, setQ] = useState("");
  const [i, setI] = useState(0);
  const d = useRef(null);
  const resultados = useMemo(() => {
    const t = q.trim().toLowerCase();
    const r = t ? clientes.filter((c) => (c.nombre + " " + c.id).toLowerCase().includes(t)) : [...clientes].sort((a, b) => b.dias_retraso - a.dias_retraso);
    return r.slice(0, 8);
  }, [q, clientes]);

  useEffect(() => {
    const el = d.current;
    if (!el) return;
    if (abierto && !el.open) {
      setQ("");
      setI(0);
      el.showModal();
    }
    if (!abierto && el.open) el.close();
  }, [abierto]);
  useEffect(() => setI(0), [q]);

  const ir = (c) => {
    if (c) {
      elegir(c.id);
      cerrar();
    }
  };
  const tecla = (e) => {
    if (e.key === "ArrowDown") (e.preventDefault(), setI((x) => Math.min(x + 1, resultados.length - 1)));
    else if (e.key === "ArrowUp") (e.preventDefault(), setI((x) => Math.max(x - 1, 0)));
    else if (e.key === "Enter") ir(resultados[i]);
  };

  return (
    <dialog ref={d} className="buscador" aria-label="Buscar cliente" onClose={cerrar} onClick={(e) => e.target === d.current && cerrar()}>
      <input autoFocus type="search" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={tecla} placeholder="Buscar cliente por nombre o ID…" role="combobox" aria-expanded="true" aria-controls="res-buscador" aria-activedescendant={resultados[i] ? `rb-${resultados[i].id}` : undefined} />
      <ul id="res-buscador" role="listbox">
        {resultados.map((c, k) => (
          <li key={c.id} id={`rb-${c.id}`} role="option" aria-selected={k === i} onMouseEnter={() => setI(k)} onClick={() => ir(c)}>
            <span><b>{c.nombre}</b> <span className="id-suave">{c.id}</span></span>
            <span className="marcas">
              {c.alerta && <span className="insignia alerta">Vencido</span>}
              <span className={`insignia seg-${c.segmento}`}>{c.segmento}</span>
            </span>
          </li>
        ))}
        {!resultados.length && <li className="vacio">Sin resultados.</li>}
      </ul>
      <p className="atajos">↑ ↓ para moverte · Enter abre la ficha · Esc cierra</p>
    </dialog>
  );
}

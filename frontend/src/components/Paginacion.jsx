// Barra de paginación accesible: contador, tamaño de página y botones con números.
export default function Paginacion({ total, pagina, paginas, setPagina, porPagina, setPorPagina, etiqueta = "resultados" }) {
  const desde = total ? (pagina - 1) * porPagina + 1 : 0;
  const hasta = Math.min(total, pagina * porPagina);
  // Ventana de números: primera, última y vecinas de la actual.
  const nums = [];
  for (let i = 1; i <= paginas; i++) if (i === 1 || i === paginas || Math.abs(i - pagina) <= 1) nums.push(i);
  const conSaltos = nums.flatMap((n, i) => (i && n - nums[i - 1] > 1 ? ["…" + n, n] : [n]));

  return (
    <nav className="paginacion" aria-label="Paginación">
      <span className="pag-info" aria-live="polite">
        {total ? `${desde.toLocaleString("es-CO")}–${hasta.toLocaleString("es-CO")} de ${total.toLocaleString("es-CO")} ${etiqueta}` : `0 ${etiqueta}`}
      </span>
      <div className="pag-botones">
        <button className="boton secundario" onClick={() => setPagina(1)} disabled={pagina <= 1} aria-label="Primera página">«</button>
        <button className="boton secundario" onClick={() => setPagina(pagina - 1)} disabled={pagina <= 1}>Anterior</button>
        {conSaltos.map((n) =>
          typeof n === "string" ? (
            <span key={n} className="pag-salto" aria-hidden="true">…</span>
          ) : (
            <button key={n} className="boton secundario pag-num" onClick={() => setPagina(n)} aria-current={n === pagina ? "page" : undefined}>
              {n}
            </button>
          )
        )}
        <button className="boton secundario" onClick={() => setPagina(pagina + 1)} disabled={pagina >= paginas}>Siguiente</button>
        <button className="boton secundario" onClick={() => setPagina(paginas)} disabled={pagina >= paginas} aria-label="Última página">»</button>
      </div>
      {setPorPagina && (
        <label className="pag-tam">
          Por página
          <select value={porPagina} onChange={(e) => setPorPagina(Number(e.target.value))}>
            {[10, 25, 50, 100].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
      )}
    </nav>
  );
}

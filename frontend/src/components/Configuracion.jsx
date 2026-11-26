import { useEffect, useMemo, useState } from "react";
import { PARAMS_POR_DEFECTO, construirDatos } from "../cargaDatos.js";

const CAMPOS = [
  ["umbral_frio_dias", "Cliente frío después de (días sin comprar)", 30, 720, 1],
  ["min_compras_frecuente", "Cliente frecuente desde (compras en 12 meses)", 1, 24, 1],
  ["factor_ciclo", "Alerta cuando los días sin comprar superan el ciclo ×", 0.5, 3, 0.1],
];

// Módulo de reglas de negocio: los umbrales son supuestos del equipo y se validan con la empresa.
// Con las tablas guardadas, las fichas se recalculan al instante y se ve el efecto antes de aplicarlo.
export default function Configuracion({ parametros, tablas, aplicar, puedeEditar }) {
  const [p, setP] = useState({ ...PARAMS_POR_DEFECTO, ...parametros });
  useEffect(() => setP({ ...PARAMS_POR_DEFECTO, ...parametros }), [parametros]);

  const valido = CAMPOS.every(([k, , min, max]) => Number.isFinite(p[k]) && p[k] >= min && p[k] <= max) && (!p.fecha_corte || /^\d{4}-\d{2}-\d{2}$/.test(p.fecha_corte));
  const vista = useMemo(() => {
    if (!tablas || !valido) return null;
    try {
      return construirDatos(tablas, p).resumen;
    } catch {
      return null;
    }
  }, [tablas, p, valido]);
  const actual = useMemo(() => (tablas ? construirDatos(tablas, { ...PARAMS_POR_DEFECTO, ...parametros }).resumen : null), [tablas, parametros]);
  const cambio = JSON.stringify(p) !== JSON.stringify({ ...PARAMS_POR_DEFECTO, ...parametros });

  const dif = (a, b) => (a === b ? "" : a > b ? ` (+${a - b})` : ` (${a - b})`);

  return (
    <section className="config">
      <h2>Configuración de reglas</h2>
      <p className="suave">Estos umbrales son supuestos del equipo, pendientes de validar con Green Services. Cambiarlos recalcula segmentos y alertas con los datos guardados en este navegador.</p>

      <div className="fila dos">
        <form
          className="tarjeta form-config"
          style={{ "--i": 0 }}
          onSubmit={(e) => {
            e.preventDefault();
            if (valido && puedeEditar) aplicar(p);
          }}
        >
          {CAMPOS.map(([k, texto, min, max, paso]) => (
            <label key={k} className="campo-rango">
              <span>{texto}</span>
              <div>
                <input type="range" min={min} max={max} step={paso} value={p[k]} disabled={!puedeEditar} onChange={(e) => setP({ ...p, [k]: Number(e.target.value) })} />
                <input type="number" min={min} max={max} step={paso} value={p[k]} disabled={!puedeEditar} onChange={(e) => setP({ ...p, [k]: e.target.value === "" ? NaN : Number(e.target.value) })} aria-label={texto} />
              </div>
            </label>
          ))}
          <label className="campo">
            Fecha de corte (vacía = última venta)
            <input type="date" value={p.fecha_corte ?? ""} disabled={!puedeEditar} onChange={(e) => setP({ ...p, fecha_corte: e.target.value || null })} />
          </label>
          {!valido && <p className="error">Revise los valores: hay alguno fuera de rango.</p>}
          <div className="heroe-acciones">
            <button className="boton" disabled={!valido || !cambio || !puedeEditar || !tablas}>Aplicar y recalcular</button>
            <button type="button" className="boton secundario" disabled={!puedeEditar} onClick={() => setP({ ...PARAMS_POR_DEFECTO })}>Valores por defecto</button>
          </div>
          {!tablas && <p className="nota">Los datos vienen de un JSON ya procesado: para recalcular, cargue los CSV/Excel o use los datos de ejemplo.</p>}
          {!puedeEditar && <p className="nota">Su rol es de consulta: puede ver las reglas, pero no cambiarlas.</p>}
        </form>

        <div className="tarjeta oscura" style={{ "--i": 1 }}>
          <h3>Vista previa</h3>
          {vista && actual ? (
            <ul className="previa">
              <li><span>Clientes en alerta</span><strong>{vista.alertas}<small>{dif(vista.alertas, actual.alertas)}</small></strong></li>
              {Object.keys(vista.por_segmento).map((s) => (
                <li key={s}><span><i className={`punto seg-${s}`} /> {s}</span><strong>{vista.por_segmento[s]}<small>{dif(vista.por_segmento[s], actual.por_segmento[s])}</small></strong></li>
              ))}
              <li><span>Clientes con compras</span><strong>{vista.clientes}</strong></li>
            </ul>
          ) : (
            <p className="kpi-sub">{tablas ? "Ajuste valores válidos para ver el efecto." : "Disponible cuando hay tablas guardadas."}</p>
          )}
          <p className="kpi-sub">Entre paréntesis, la diferencia frente a las reglas que se usan ahora.</p>
        </div>
      </div>
    </section>
  );
}

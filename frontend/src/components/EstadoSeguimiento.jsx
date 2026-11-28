import { ESTADOS } from "../hooks/useSeguimiento.js";

export default function EstadoSeguimiento({ valor = "pendiente", cambiar, deshabilitado, nombre }) {
  return (
    <select className={`estado-seg e-${valor}`} value={valor} disabled={deshabilitado} onChange={(e) => cambiar(e.target.value)} aria-label={`Seguimiento de ${nombre}`}>
      {ESTADOS.map(([k, t]) => (
        <option key={k} value={k}>{t}</option>
      ))}
    </select>
  );
}

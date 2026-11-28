import { useEffect, useRef, useState } from "react";
import { TIPOS, asuntoDe, redactar, tipoSugerido } from "../mensajes.js";

const FIRMA = "ficha360.firma";
const leerFirma = () => {
  try {
    return localStorage.getItem(FIRMA) || "";
  } catch {
    return "";
  }
};

// Ventana con el mensaje listo para contactar al cliente: editable, con copiar, WhatsApp y correo.
// `sinFondo` (modo presentación) la abre sin bloquear el resto de la pantalla.
export default function Contactar({ destino, cerrar, sinFondo = false, avisar, seg }) {
  const d = useRef(null);
  const [tipo, setTipo] = useState("recompra");
  const [firma, setFirma] = useState(leerFirma);
  const [texto, setTexto] = useState("");
  const [editado, setEditado] = useState(false);
  const cliente = destino?.cliente;
  const venc = destino?.venc ?? cliente?.venc_proximo ?? null;

  useEffect(() => {
    const el = d.current;
    if (!el) return;
    if (destino && !el.open) {
      if (sinFondo) {
        el.show();
        document.activeElement?.blur?.(); // en presentación el foco no debe quedar en la ventana: el pasador sigue mandando
      } else el.showModal();
    }
    if (!destino && el.open) el.close();
  }, [destino, sinFondo]);

  useEffect(() => {
    if (!cliente) return;
    const t = destino.tipo ?? tipoSugerido(cliente, destino.venc ?? cliente.venc_proximo);
    setTipo(t);
    setEditado(false);
  }, [destino, cliente]);

  useEffect(() => {
    if (cliente && !editado) setTexto(redactar(tipo, cliente, venc, firma));
  }, [tipo, cliente, venc, firma, editado]);

  const guardarFirma = (v) => {
    setFirma(v);
    try {
      localStorage.setItem(FIRMA, v);
    } catch {
      /* sin almacenamiento */
    }
  };
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(texto);
      avisar?.("ok", "Mensaje copiado");
    } catch {
      d.current?.querySelector("textarea")?.select();
      avisar?.("aviso", "Selecciona el texto y cópialo con Ctrl+C");
    }
  };

  return (
    <dialog ref={d} className={`contactar ${sinFondo ? "sin-fondo" : ""}`} aria-label="Mensaje para contactar al cliente" onClose={cerrar} onClick={(e) => e.target === d.current && cerrar()}>
      {cliente && (
        <div className="contactar-cuerpo">
          <header>
            <div>
              <p className="miga">Contactar</p>
              <h2>{cliente.nombre}</h2>
              {cliente.motivos?.length > 0 && <p className="suave">Por qué: {cliente.motivos.join(" · ")}</p>}
            </div>
            <button className="icono-boton" onClick={cerrar} aria-label="Cerrar">✕</button>
          </header>
          <div className="chips-filtro" role="group" aria-label="Tipo de mensaje">
            {TIPOS.map(([k, t]) => (
              <button key={k} className="chip-filtro" aria-pressed={tipo === k} onClick={() => (setTipo(k), setEditado(false))}>
                {t}
              </button>
            ))}
          </div>
          <label className="campo">
            Su nombre (firma del mensaje)
            <input value={firma} onChange={(e) => guardarFirma(e.target.value)} placeholder="Ej.: David Mosquera" />
          </label>
          <label className="campo">
            Mensaje (puedes editarlo)
            <textarea rows={9} value={texto} onChange={(e) => (setTexto(e.target.value), setEditado(true))} />
          </label>
          <div className="acciones-contactar">
            <button className="boton" onClick={copiar}>Copiar mensaje</button>
            <a className="boton secundario" href={`https://wa.me/?text=${encodeURIComponent(texto)}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
            {seg?.puede && (
              <button className="boton secundario" onClick={() => (seg.guardar(cliente.id, { estado: "contactado" }), avisar?.("ok", "Marcado como contactado"))} disabled={seg.mapa[cliente.id]?.estado === "contactado"}>
                {seg.mapa[cliente.id]?.estado === "contactado" ? "✓ Contactado" : "Marcar contactado"}
              </button>
            )}
            <a className="boton secundario" href={`mailto:?subject=${encodeURIComponent(asuntoDe(tipo, cliente))}&body=${encodeURIComponent(texto)}`}>Correo</a>
          </div>
          <p className="suave">Es un borrador: revísalo antes de enviarlo. No se envía nada desde la app.</p>
        </div>
      )}
    </dialog>
  );
}

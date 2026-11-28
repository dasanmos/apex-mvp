import { useCallback, useEffect, useMemo, useState } from "react";
import { escucharSeguimiento, guardarSeguimientoNube } from "../auth/firebase.js";

export const ESTADOS = [
  ["pendiente", "Pendiente"],
  ["contactado", "Contactado"],
  ["gestion", "En gestión"],
  ["resuelto", "Resuelto"],
];
const CLAVE = "ficha360.seguimiento";
const leer = () => {
  try {
    return JSON.parse(localStorage.getItem(CLAVE) || "{}");
  } catch {
    return {};
  }
};

// Estado y notas por cliente. Con inicio de sesión se comparten con el equipo (Firestore, colección «seguimiento»);
// si Firestore no responde o las reglas aún no se publicaron, se guardan solo en este navegador.
export function useSeguimiento({ conLogin, nombre, avisar }) {
  const [mapa, setMapa] = useState(leer);
  const [nube, setNube] = useState(false);

  useEffect(() => {
    if (!conLogin) return;
    let baja = () => {};
    try {
      baja = escucharSeguimiento(
        (m) => (setMapa((prev) => ({ ...prev, ...m })), setNube(true)),
        () => setNube(false)
      );
    } catch {
      setNube(false);
    }
    return () => baja();
  }, [conLogin]);

  const guardar = useCallback(
    async (id, cambio) => {
      const nuevo = { ...cambio, por: nombre || "", fecha: new Date().toISOString() };
      setMapa((prev) => {
        const m = { ...prev, [id]: { ...prev[id], ...nuevo } };
        try {
          localStorage.setItem(CLAVE, JSON.stringify(m));
        } catch {
          /* sin almacenamiento */
        }
        return m;
      });
      if (conLogin && nube) {
        try {
          await guardarSeguimientoNube(id, { ...cambio, por: nombre || "" });
        } catch {
          avisar?.("aviso", "No se pudo compartir con el equipo; quedó guardado en este navegador");
        }
      }
    },
    [conLogin, nube, nombre, avisar]
  );

  const conteo = useMemo(() => {
    const c = { contactado: 0, gestion: 0, resuelto: 0 };
    Object.values(mapa).forEach((v) => v?.estado in c && c[v.estado]++);
    return c;
  }, [mapa]);

  return { mapa, guardar, compartido: conLogin && nube, conteo };
}

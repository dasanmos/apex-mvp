import { useCallback, useEffect, useState } from "react";

// Tema claro/oscuro. Se aplica en <html data-theme="...">; el script de index.html lo pone antes de pintar para evitar parpadeos.
const LLAVE = "tema-ficha360";
const leer = () => {
  try {
    const g = localStorage.getItem(LLAVE);
    if (g === "light" || g === "dark") return g;
  } catch {
    /* sin almacenamiento: se usa la preferencia del sistema */
  }
  return null;
};
const delSistema = () => (window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light");

export function useTema() {
  const [tema, setTema] = useState(() => leer() ?? delSistema());

  useEffect(() => {
    document.documentElement.dataset.theme = tema;
  }, [tema]);

  // Si la persona no eligió un tema, sigue los cambios del sistema.
  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
    if (!mq) return;
    const alCambiar = () => leer() ?? setTema(mq.matches ? "dark" : "light");
    mq.addEventListener("change", alCambiar);
    return () => mq.removeEventListener("change", alCambiar);
  }, []);

  const alternar = useCallback(() => {
    setTema((t) => {
      const n = t === "dark" ? "light" : "dark";
      try {
        localStorage.setItem(LLAVE, n);
      } catch {
        /* sin almacenamiento */
      }
      return n;
    });
  }, []);

  return [tema, alternar];
}

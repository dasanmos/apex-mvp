import { useCallback, useEffect, useState } from "react";

// Tema claro/oscuro. Se aplica en <html data-theme="...">; el script de index.html lo pone antes de pintar para evitar parpadeos.
// El modo claro es el predeterminado: solo se usa el oscuro si la persona lo eligió con el botón.
const LLAVE = "tema-ficha360";
const leer = () => {
  try {
    const g = localStorage.getItem(LLAVE);
    if (g === "light" || g === "dark") return g;
  } catch {
    /* sin almacenamiento: se usa el modo claro */
  }
  return null;
};

export function useTema() {
  const [tema, setTema] = useState(() => leer() ?? "light");

  useEffect(() => {
    document.documentElement.dataset.theme = tema;
  }, [tema]);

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

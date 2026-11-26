import { useCallback, useState } from "react";

const CLAVE = "ficha360.favoritos";
const leer = () => {
  try {
    return new Set(JSON.parse(localStorage.getItem(CLAVE) || "[]"));
  } catch {
    return new Set();
  }
};

// Clientes marcados con estrella; se guardan solo en este navegador (si el almacenamiento falla, siguen en memoria).
export function useFavoritos() {
  const [favs, setFavs] = useState(leer);
  const alternar = useCallback((id) => {
    setFavs((prev) => {
      const n = new Set(prev);
      n.has(id) ? n.delete(id) : n.add(id);
      try {
        localStorage.setItem(CLAVE, JSON.stringify([...n]));
      } catch {
        /* sin almacenamiento */
      }
      return n;
    });
  }, []);
  return [favs, alternar];
}

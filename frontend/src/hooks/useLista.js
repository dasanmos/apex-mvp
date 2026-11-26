import { useEffect, useMemo, useState } from "react";

// Búsqueda + orden + paginación para listas largas. `filtrar(item, q)` y `comparadores[clave](a,b)` los define cada vista.
export function useLista(items, { filtrar, comparadores, ordenInicial, tamano = 25 }) {
  const [q, setQ] = useState("");
  const [orden, setOrden] = useState(ordenInicial); // { clave, dir: 1 | -1 }
  const [pagina, setPagina] = useState(1);
  const [porPagina, setPorPagina] = useState(tamano);

  const filtrados = useMemo(() => {
    const t = q.trim().toLowerCase();
    const r = items.filter((x) => filtrar(x, t));
    const cmp = comparadores[orden.clave];
    return cmp ? [...r].sort((a, b) => cmp(a, b) * orden.dir) : r;
  }, [items, q, orden, filtrar, comparadores]);

  const paginas = Math.max(1, Math.ceil(filtrados.length / porPagina));
  const actual = Math.min(pagina, paginas);
  const visibles = useMemo(() => filtrados.slice((actual - 1) * porPagina, actual * porPagina), [filtrados, actual, porPagina]);

  // Cualquier cambio de búsqueda, filtro u orden vuelve a la primera página.
  const reiniciar = () => setPagina(1);
  useEffect(reiniciar, [q, orden, porPagina, items]);

  const ordenarPor = (clave) => setOrden((o) => (o.clave === clave ? { clave, dir: -o.dir } : { clave, dir: 1 }));

  return { q, setQ, orden, setOrden, ordenarPor, pagina: actual, setPagina, paginas, porPagina, setPorPagina, filtrados, visibles, reiniciar };
}

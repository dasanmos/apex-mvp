import { useEffect, useState } from "react";

// true cuando la pantalla es de celular o tableta pequeña. El límite (900 px) debe coincidir con el @media de App.css.
export default function useMovil(consulta = "(max-width: 900px)") {
  const [movil, setMovil] = useState(() => window.matchMedia(consulta).matches);
  useEffect(() => {
    const m = window.matchMedia(consulta);
    const cambio = () => setMovil(m.matches);
    cambio();
    m.addEventListener("change", cambio);
    return () => m.removeEventListener("change", cambio);
  }, [consulta]);
  return movil;
}

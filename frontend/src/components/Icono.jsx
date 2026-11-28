// Íconos de línea propios (24×24), dibujados con el color del texto.
const TRAZOS = {
  inicio: "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
  panel: "M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z",
  resumen: "M5 20V10M12 20V4M19 20v-7",
  clientes: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M16 3.5a4 4 0 0 1 0 7.5M22 21a7 7 0 0 0-4.5-6.5",
  ficha: "M4 4h16v16H4zM8 9h8M8 13h8M8 17h5",
  alertas: "M12 3a6 6 0 0 0-6 6v4l-2 3h16l-2-3V9a6 6 0 0 0-6-6zM10 19a2 2 0 0 0 4 0",
  vencimientos: "M4 6h16v15H4zM4 10h16M9 3v5M15 3v5M9 15l2 2 4-4",
  calidad: "M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6zM8.5 12l2.5 2.5 4.5-5",
  registro: "M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01",
  configuracion: "M4 7h10M18 7h2M4 17h4M12 17h8M14 4v6M8 14v6",
  usuarios: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0M19 8v4M17 10h4",
  informe: "M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h7M9 9h2",
  presentar: "M7 4v16l13-8z",
  menu: "M4 6h16M4 12h16M4 18h16",
  cerrar: "M6 6l12 12M18 6 6 18",
  plegar: "M15 6l-6 6 6 6",
  buscar: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4",
  subir: "M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3",
  salir: "M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 16l4-4-4-4M14 12H3",
  base: "M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zM4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3",
  borrar: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13",
  chispa: "M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6",
  ok: "M5 12.5l4.5 4.5L19 7",
  info: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 8h.01",
};

export default function Icono({ nombre, tam = 20, className = "" }) {
  return (
    <svg className={`icono ${className}`} width={tam} height={tam} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d={TRAZOS[nombre] ?? TRAZOS.info} />
    </svg>
  );
}

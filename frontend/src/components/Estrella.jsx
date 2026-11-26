export default function Estrella({ activo, alternar, nombre }) {
  return (
    <button
      type="button"
      className={`estrella ${activo ? "on" : ""}`}
      onClick={(e) => {
        e.stopPropagation();
        alternar();
      }}
      aria-pressed={!!activo}
      aria-label={`${activo ? "Quitar de favoritos a" : "Marcar como favorito a"} ${nombre}`}
      title={activo ? "Quitar de favoritos" : "Marcar como favorito"}
    >
      {activo ? "★" : "☆"}
    </button>
  );
}

// Base de datos local del navegador (IndexedDB). Guarda las tablas cargadas, los parámetros y el historial de
// cargas para que la información siga ahí al recargar. Nada de esto sale del equipo: no hay servidor de datos.
// Si el navegador no permite IndexedDB (modo privado estricto, por ejemplo), la app sigue funcionando en memoria.

const NOMBRE = "ficha360-apex";
const VERSION = 1;
const KV = "estado"; // claves: "actual" (última carga) y "parametros"
const HISTORIAL = "historial"; // una fila por carga: fecha, archivos y conteos (sin los datos)
const MAX_HISTORIAL = 30;

let conexion = null;

function abrir() {
  if (conexion) return conexion;
  conexion = new Promise((resolver, rechazar) => {
    if (!("indexedDB" in window)) return rechazar(new Error("Este navegador no permite guardar datos locales."));
    const p = indexedDB.open(NOMBRE, VERSION);
    p.onupgradeneeded = () => {
      const db = p.result;
      if (!db.objectStoreNames.contains(KV)) db.createObjectStore(KV);
      if (!db.objectStoreNames.contains(HISTORIAL)) db.createObjectStore(HISTORIAL, { keyPath: "id", autoIncrement: true });
    };
    p.onsuccess = () => resolver(p.result);
    p.onerror = () => rechazar(p.error);
    p.onblocked = () => rechazar(new Error("Cierre las otras pestañas de la app y vuelva a intentar."));
  });
  conexion.catch(() => (conexion = null));
  return conexion;
}

// Ejecuta `fn(almacen)` en una transacción y resuelve con el resultado de la última petición.
async function tx(almacen, modo, fn) {
  const db = await abrir();
  return new Promise((resolver, rechazar) => {
    const t = db.transaction(almacen, modo);
    const peticion = fn(t.objectStore(almacen));
    t.oncomplete = () => resolver(peticion?.result);
    t.onerror = () => rechazar(t.error);
    t.onabort = () => rechazar(t.error ?? new Error("Se canceló la operación en la base local."));
  });
}

export const leer = (clave) => tx(KV, "readonly", (s) => s.get(clave));
export const guardar = (clave, valor) => tx(KV, "readwrite", (s) => s.put(valor, clave));

export async function agregarHistorial(entrada) {
  await tx(HISTORIAL, "readwrite", (s) => s.add({ ...entrada, fecha: new Date().toISOString() }));
  const todas = await leerHistorial();
  if (todas.length > MAX_HISTORIAL) {
    const sobran = todas.slice(MAX_HISTORIAL).map((h) => h.id);
    await tx(HISTORIAL, "readwrite", (s) => {
      let ultima;
      for (const id of sobran) ultima = s.delete(id);
      return ultima;
    });
  }
}

// Más reciente primero.
export const leerHistorial = async () => ((await tx(HISTORIAL, "readonly", (s) => s.getAll())) ?? []).reverse();

export async function borrarTodo() {
  await tx(KV, "readwrite", (s) => s.clear());
  await tx(HISTORIAL, "readwrite", (s) => s.clear());
}

// Espacio usado por el sitio en este navegador (aproximado), en bytes.
export async function espacio() {
  try {
    const e = await navigator.storage?.estimate?.();
    return e ? { usado: e.usage ?? 0, cuota: e.quota ?? 0 } : null;
  } catch {
    return null;
  }
}

// Pide al navegador que no borre estos datos cuando le falte espacio (si lo permite).
export async function pedirPersistencia() {
  try {
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}

// Firebase Auth (inicio de sesión) + Firestore (roles). La configuración web de Firebase NO es un secreto:
// se lee de public/config.json (clave "firebase"), así se puede cambiar en el sitio sin recompilar.
// Si no hay configuración, la app corre sin login (solo para desarrollo local).
import { initializeApp, getApps } from "firebase/app";
import {
  getAuth,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  sendPasswordResetEmail,
  createUserWithEmailAndPassword,
} from "firebase/auth";
import { getFirestore, doc, getDoc, setDoc, updateDoc, deleteDoc, collection, onSnapshot, serverTimestamp } from "firebase/firestore";

export const ROLES = {
  admin: "Administrador",
  analista: "Analista",
  lector: "Lector",
};

let app = null;
let cfg = null;

export function iniciarFirebase(config) {
  if (!config?.apiKey || !config?.projectId) return false;
  cfg = config;
  app = getApps().find((a) => a.name === "[DEFAULT]") ?? initializeApp(config);
  return true;
}

const auth = () => getAuth(app);
const db = () => getFirestore(app);

export const escucharSesion = (cb) => onAuthStateChanged(auth(), cb);
export const entrar = (correo, clave) => signInWithEmailAndPassword(auth(), correo, clave);
export const salir = () => signOut(auth());
export const recuperarClave = (correo) => sendPasswordResetEmail(auth(), correo);

// Perfil = documento usuarios/{uid}: { nombre, correo, rol, activo }.
export async function leerPerfil(uid) {
  const s = await getDoc(doc(db(), "usuarios", uid));
  return s.exists() ? s.data() : null;
}

export const escucharUsuarios = (cb, alError) =>
  onSnapshot(
    collection(db(), "usuarios"),
    (snap) => cb(snap.docs.map((d) => ({ uid: d.id, ...d.data() }))),
    alError
  );

// Crea la cuenta con una app secundaria para NO cerrar la sesión del administrador.
export async function crearUsuario({ nombre, correo, clave, rol }) {
  const secundaria = initializeApp(cfg, `secundaria-${Date.now()}`);
  try {
    const authSec = getAuth(secundaria);
    const cred = await createUserWithEmailAndPassword(authSec, correo, clave);
    await setDoc(doc(db(), "usuarios", cred.user.uid), {
      nombre,
      correo: correo.toLowerCase(),
      rol,
      activo: true,
      creado: serverTimestamp(),
    });
    await signOut(authSec);
    // Correo para que la persona elija su propia clave y la temporal quede inservible.
    await sendPasswordResetEmail(auth(), correo);
  } finally {
    const { deleteApp } = await import("firebase/app");
    await deleteApp(secundaria);
  }
}

export const cambiarRol = (uid, rol) => updateDoc(doc(db(), "usuarios", uid), { rol });
export const cambiarActivo = (uid, activo) => updateDoc(doc(db(), "usuarios", uid), { activo });

// Edita nombre, rol y estado. El correo no se cambia desde aquí: modificar el correo de OTRA cuenta de Firebase
// Authentication exige el Admin SDK (un servidor). Si hay que cambiarlo, se elimina el acceso y se crea de nuevo.
export const editarUsuario = (uid, { nombre, rol, activo }) => updateDoc(doc(db(), "usuarios", uid), { nombre, rol, activo });

// Quita el acceso a la app (borra el perfil en Firestore: sin perfil, la persona queda en «Sin acceso»).
// La cuenta de Firebase Authentication NO se borra desde el navegador; eso se hace en la consola de Firebase.
export const eliminarPerfil = (uid) => deleteDoc(doc(db(), "usuarios", uid));

// Envía el correo de Firebase para que la persona elija una contraseña nueva.
export const restablecerClave = (correo) => sendPasswordResetEmail(auth(), correo);

// Seguimiento de alertas: un documento por cliente en seguimiento/{id} con { estado, nota, por, actualizado }.
export const escucharSeguimiento = (cb, alError) =>
  onSnapshot(
    collection(db(), "seguimiento"),
    (snap) => cb(Object.fromEntries(snap.docs.map((d) => [decodeURIComponent(d.id), d.data()]))),
    alError
  );
export const guardarSeguimientoNube = (id, datos) =>
  setDoc(doc(db(), "seguimiento", encodeURIComponent(id)), { ...datos, actualizado: serverTimestamp() }, { merge: true });

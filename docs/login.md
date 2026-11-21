# Inicio de sesión y roles (Firebase)

La app pide correo y contraseña. Los usuarios y sus roles viven en Firebase (Authentication + Firestore).
**Solo se guardan nombre, correo y rol; nunca datos de clientes.** Los datos se siguen procesando en el navegador.

| Rol | Puede |
| --- | --- |
| Administrador | Todo, más la pestaña **Usuarios** (crear, cambiar rol, activar/desactivar). |
| Analista | Cargar archivos, ver todo y descargar CSV. |
| Lector | Solo consultar. |

## Configuración (una sola vez, ≈10 min)
1. https://console.firebase.google.com → **Agregar proyecto** (plan Spark, gratis).
2. **Build → Authentication → Comenzar → Correo/contraseña → Habilitar**.
3. **Authentication → Settings → Authorized domains → Agregar** el dominio de Netlify (`xxxx.netlify.app`).
4. **Build → Firestore Database → Crear base de datos** (modo producción).
5. Pestaña **Rules** → pega el contenido de `firestore.rules` → **Publicar**.
6. **Project settings (⚙) → Your apps → `</>` Web** → registra la app y copia el objeto `firebaseConfig`.
7. Pégalo en `frontend/public/config.json`:
   ```json
   { "chatUrl": "", "firebase": { "apiKey": "...", "authDomain": "...", "projectId": "...", "appId": "..." } }
   ```
   (La configuración web de Firebase no es un secreto; la seguridad está en las reglas.)
8. **Primer administrador** (a mano, una vez):
   - Authentication → Users → **Add user** (tu correo y una contraseña). Copia su **UID**.
   - Firestore → **Start collection** `usuarios` → ID del documento = ese UID → campos:
     `nombre` (string), `correo` (string), `rol` = `admin` (string), `activo` = `true` (boolean).
9. Publica el sitio, entra con ese correo y crea al resto desde **Usuarios**.

Sin `firebase` en `config.json` la app abre **sin login** (solo para desarrollo local). Para producción, configúralo.

## Notas de seguridad
- Los permisos de la interfaz (ocultar botones) no son una barrera por sí solos; las reglas de Firestore protegen la lista de usuarios.
- El sitio ya no trae clientes de ejemplo: todo se sube con «Cargar archivos» y vive solo en el navegador (al recargar se borra). **Nunca publiques datos reales en el repo.**
- Desactivar un usuario bloquea su acceso a la app; para borrar su cuenta, hazlo en Authentication.

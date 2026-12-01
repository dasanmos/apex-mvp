# Ficha 360° de clientes · Green Services and Solutions

Prototipo (MVP) del **Reto 4: IA en operaciones** de la hackatón EstudIA. Equipo **Apex (E-UUBH)**.

**Solución:** una ficha 360° por cliente (qué compró, cuándo, cuánto y en qué segmento está) con alertas
de recompra cuando un cliente supera su ciclo habitual de compra, y un asistente para preguntarle a la ficha.

> ⚠️ **Todos los datos de este repositorio son sintéticos.** La empresa pidió no divulgar sus datos.
> Nunca subas datos reales a GitHub, Colab, AWS ni a la demo publicada. El `.gitignore` bloquea
> `data/real/`, los `.csv`/`.xlsx` de `data/` y `frontend/public/fichas_real*.json`.

## Cómo funciona

```
Colab o Python ─► SQLite ─► fichas_ejemplo.json ─► App React ─► (opcional) AWS Lambda ─► OpenRouter
datos sintéticos  une por     ficha 360°, segmentos,   fichas, alertas,   la clave vive en
                  cliente     alertas y calidad        chat y CSV         AWS, nunca en React
```

### Link de la aplicacion
<https://ficha360-apex.netlify.app/#/inicio>

| Carpeta | Contenido |
| --- | --- |
| `scripts/generar_fichas.py` | Genera datos, base SQLite y JSON. Es la fuente de verdad. |
| `notebooks/01_generar_fichas.ipynb` | El mismo código para Colab (se regenera con `scripts/build_notebook.py`). |
| `frontend/` | App en React + Vite. |
| `aws/` | Chat con IA: función Lambda, plantilla CloudFormation y script de despliegue. |
| `docs/` | Decisiones técnicas, supuestos y plan de trabajo. |

## Módulos de la app

| Grupo | Módulo | Qué hace |
| --- | --- | --- |
| General | **Inicio** | Arrastrar y soltar CSV, Excel o JSON; datos de ejemplo; estado de la base local e historial de cargas. |
| General | **Panel** y **Resumen** | Indicadores, tendencias de 12 meses, TRM, segmentos y reglas en uso. |
| Clientes | **Clientes**, **Fichas 360°**, **Alertas**, **Vencimientos** | Búsqueda, filtros, orden, favoritos, línea de compras, chat de la ficha y exportación a CSV. |
| General | **Informe Gerencia** | Hoja única (Carta) con indicadores, clientes a contactar y vencimientos; se guarda como PDF desde «Imprimir». |
| Clientes | **Prioridad y Contactar** | Puntaje 0–100 por cliente (retraso, valor, vencimiento, tipo) y mensaje listo para copiar, WhatsApp o correo. |
| General | **Presentar** | Modo presentación manual, sin tiempos: → avanza, ← vuelve, G muestra u oculta el guion, Esc sale. |
| General | **Pronóstico** | En el Panel: proyección lineal de ventas a 3 meses con su rango de error (guía, a validar con la empresa). |
| Clientes | **Recompra y seguimiento** | Próxima compra estimada y producto sugerido por cliente; estado y notas del equipo (se comparten por Firestore si se publica `firestore.rules`). |
| Datos | **Calidad**, **Configuración**, **Registro**, **Usuarios** | Chequeo de calidad, umbrales editables con vista previa, bitácora de la sesión y roles (solo administradores). |

- **Base de datos local:** lo cargado se guarda en **IndexedDB** del navegador y se restaura al abrir la app.
  Nunca sale del equipo (no hay servidor de datos); se borra desde *Inicio → Borrar datos locales*.
- **Menú lateral** plegable por módulos (cajón con botón de hamburguesa en celular), URL por vista (`#/alertas`),
  transiciones entre vistas (View Transitions API), modo claro/oscuro y avisos.
- **Carga flexible:** CSV con `,` o `;`, encabezados con mayúsculas, tildes o espacios, fechas `AAAA-MM-DD` o
  `DD/MM/AAAA`, números como `1.234.567,50` y celdas de fecha de Excel.
- **Una compra = un día con compras** del cliente (varias líneas el mismo día cuentan una vez), igual en la app y en Python.

## 1. Ver la app en tu computador

```bash
pip install pandas numpy
python scripts/generar_fichas.py        # opcional: genera un JSON de ejemplo para cargar
cd frontend && npm install && npm run dev   # http://localhost:5173
```

Sin archivos a mano, use **Inicio → Usar datos de ejemplo** (sintéticos, generados en el navegador).
El chat funciona de inmediato en **modo sin conexión** (responde por reglas en el navegador, sin enviar datos a nadie).

## 2. Hosting gratis

Elige una opción (todas gratis):

| Opción | Pasos | Repo privado |
| --- | --- | --- |
| **Netlify Drop** (la más rápida, sin repo) | En `app.netlify.com/drop`, arrastra la carpeta del sitio ya compilado (`sitio-listo`). Te da una URL. | No hace falta repo |
| **Netlify con GitHub** | New site → Import from Git → elige el repo. `netlify.toml` ya trae la configuración. | Sí |
| **Cloudflare Pages** | Connect to Git → Build command `npm run build`, root `frontend`, output `dist`. | Sí |
| **GitHub Pages** | Settings → Pages → Source: GitHub Actions (`.github/workflows/deploy.yml`). | Solo repos públicos en plan gratis |

## 3. Chat con IA en AWS (opcional)

1. **Crea una clave nueva** en openrouter.ai/keys y ponle un límite de gasto. No la pegues en chats, código ni GitHub.
2. Abre **AWS CloudShell** (botón `>_` en la consola de AWS, ya trae la CLI).
3. Sube el zip del repo (Actions → Upload file) y ejecuta:
   ```bash
   unzip ficha360-green-services.zip && cd ficha360-green-services
   bash aws/desplegar.sh
   ```
   Te pide la clave (no se muestra), la guarda cifrada en SSM y crea Lambda + API HTTP.
   Al final imprime la URL del chat.
4. Pega la URL en `config.json` del sitio (en `frontend/public/` antes de compilar, o directamente en el sitio publicado):
   ```json
   { "chatUrl": "https://xxxx.execute-api.us-east-1.amazonaws.com/chat" }
   ```
5. Para cambiar de modelo: `bash aws/desplegar.sh Modelo=anthropic/claude-3.5-haiku` (cualquiera de openrouter.ai/models).

Protecciones incluidas: la clave nunca sale de AWS, la API limita a 2 solicitudes por segundo (ráfagas de 5), la
pregunta se corta a 500 caracteres y el contexto a 6000. Para borrar todo: `aws cloudformation delete-stack --stack-name ficha360-chat`.

> El chat con IA envía los datos del cliente seleccionado a OpenRouter y al proveedor del modelo.
> Con datos sintéticos no hay problema. **Con datos reales no lo actives sin permiso de la organización.**

## Qué incluye hoy

- [x] SQLite con clientes, ventas y TRM, unidos por ID de cliente.
- [x] Ficha 360° con línea de tiempo de compras y ciclo vencido.
- [x] Alertas ordenadas por retraso, exportables a CSV.
- [x] Segmentos frecuente, ocasional y frío; base instalada.
- [x] TRM junto a cada venta (COP y USD).
- [x] Chequeo de calidad (duplicados, IDs vacíos, ventas sin cliente, sin TRM).
- [x] Chat por reglas (sin conexión) y chat con IA (AWS + OpenRouter).
- [x] Hosting gratis.
- [x] Cargar CSV/Excel en el navegador (sin enviar datos a servidores); validado con el paquete de prueba el 21 de nov.
- [x] Base de datos local (IndexedDB), menú por módulos, configuración de reglas y transiciones (26 de nov).
- [ ] Probar con la muestra enmascarada real de la empresa (solo en local).
- [ ] Tablero de márgenes con la TRM y reporte mensual (planificar).

Bitácora del encuentro 2: [`docs/encuentro2.md`](docs/encuentro2.md). Detalle en [`docs/plan.md`](docs/plan.md). Supuestos y preguntas abiertas en [`docs/decisiones.md`](docs/decisiones.md).

## Pruebas

```bash
cd frontend && npm test   # 16 pruebas: lectura de datos, ciclos y alertas, prioridad, mensajes y pronóstico
```

GitHub Actions (`.github/workflows/ci.yml`) corre las pruebas y la compilación en cada push y pull request.

## Autores

* **David Santiago Mosquera Mosquera** - *Frontend Developer* - [serena](https://serena.infinityfreeapp.com/public/)
* **Lina María Montaño Ramírez** - *Backend Developer IA* - [calypsobronte](https://www.linkedin.com/in/calypsobronte/)
* **Jhonatan Lezcano Sanchez** - *Backend Developer* - [jhonatan-ls](https://www.linkedin.com/in/jhonatan-ls/)
* **Laura Yesenia Monsalve Monsalve** - *UX Designer*
* **Karen Lorena Galindo Gasca** - *QA Tests*
* **Alejandra Maria Pacheco Restrepo** - *QA Tests*


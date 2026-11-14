# Ficha 360° de clientes · Green Services and Solutions

**Reto 4: IA en operaciones** · Hackatón Estud-IA 2026 · Equipo **Apex (E-UUBH)**

Prototipo (MVP) de una **ficha 360° por cliente con alertas de recompra**. Reúne en un solo lugar lo que hoy
está disperso en varias plataformas y Excel (qué compró cada cliente, cuándo, cuánto y en qué segmento está)
y avisa cuándo un cliente supera su ciclo habitual de compra, para que Operaciones y los equipos comerciales
actúen de forma proactiva y no solo reactiva.

> ⚠️ **Todos los datos de este repositorio son sintéticos.** La empresa pidió no divulgar sus datos.
> Nunca subas datos reales a GitHub, Colab, Netlify ni a ningún servicio externo. El `.gitignore` bloquea
> `data/real/`, los `.csv`/`.xlsx` de `data/` y `frontend/public/fichas_real*.json`.

## Enlaces

| Qué | Dónde |
| --- | --- |
| Demo publicada | Netlify, proyecto `ficha360-apex` |
| Prototipo en Figma | https://www.figma.com/design/Wq3UYlkgRjXhyEIMkLxFZe |
| Decisiones y supuestos | [`docs/decisiones.md`](docs/decisiones.md) |
| Plan de trabajo | [`docs/plan.md`](docs/plan.md) |
| Respuestas del plan en el portal | [`docs/respuestas_plan.md`](docs/respuestas_plan.md) |
| Despliegue (GitHub, Netlify, Figma) | [`docs/despliegue.md`](docs/despliegue.md) |

## Equipo

| Integrante | Rol |
| --- | --- |
| David Santiago Mosquera Mosquera | Documentador |
| Laura Yesenia Monsalve Monsalve | Coordinador |
| Jhonatan Lezcano Sanchez | Investigador |
| Lina Maria Montano Ramirez | Diseñador |
| Karen Lorena Galindo Gasca | Comunicador |
| Alejandra Maria Pacheco Restrepo | Rol por definir |

## Cómo funciona

```
Colab o Python ─► SQLite ─► fichas_ejemplo.json ─► App React ─► (opcional) AWS Lambda ─► OpenRouter
datos sintéticos  une por     ficha 360°, segmentos,   fichas, alertas,   la clave vive en AWS,
                  cliente     alertas y calidad        chat y CSV         nunca en React
```

Funciones del MVP (MoSCoW):

- **Must:** cargar datos, unir por ID de cliente, ficha 360°, alerta de ciclo vencido.
- **Should:** segmentos (frecuente, ocasional, frío), TRM por venta, chequeo de calidad, exportar alertas a CSV.
- **Could / Won't:** tablero con filtros y alertas por correo (could); modelo predictivo, API y software de pago (won't).

### Reglas de negocio (supuestos por validar con la empresa)

| Regla | Valor actual |
| --- | --- |
| Ciclo habitual de compra | Mediana de días entre compras del cliente |
| Alerta de recompra | Días sin comprar > ciclo habitual |
| Cliente frío | Más de 180 días sin comprar |
| Cliente frecuente | 4 o más compras en los últimos 12 meses |
| Base instalada | Dato sintético; definición real pendiente |

## Estructura del repositorio

| Carpeta o archivo | Contenido |
| --- | --- |
| `frontend/` | App en React + Vite (fichas, alertas, calidad, chat). |
| `scripts/generar_fichas.py` | Genera datos sintéticos, base SQLite y `fichas_ejemplo.json`. Fuente de verdad. |
| `scripts/generar_excel_prueba.py` | Crea un Excel de prueba con casos conocidos y su JSON equivalente. |
| `notebooks/01_generar_fichas.ipynb` | El mismo código para Colab (se regenera con `scripts/build_notebook.py`). |
| `aws/` | Chat con IA opcional: función Lambda, plantilla CloudFormation y script de despliegue. |
| `docs/` | Decisiones, plan, respuestas del portal, guía de ramas, wireframes (`docs/figma/`) y entregables. |
| `netlify.toml` | Configuración de Netlify (base `frontend`, comando `npm run build`, carpeta `dist`). |

## Ver la app en tu computador

```bash
pip install pandas numpy
python scripts/generar_fichas.py            # opcional: ya viene un JSON de ejemplo
cd frontend && npm install && npm run dev   # http://localhost:5173
```

En la pestaña **Carga** puedes usar los datos de ejemplo o cargar tu propio JSON de fichas (por ejemplo, el que
genera `python scripts/generar_excel_prueba.py`). El chat funciona de inmediato en **modo sin conexión**
(responde por reglas en el navegador, sin enviar datos a nadie).

## Ramas

| Rama | Uso |
| --- | --- |
| `master` | Versión estable y presentable; es la que publica Netlify. |
| `developer` | Integración del trabajo diario. |
| `feature/<tema>` | Una rama corta por tarea, creada desde `developer`. |

Flujo: `feature/<tema>` → pull request a `developer` → cuando está probado, pull request de `developer` a `master`.
Más detalle en [`docs/ramas.md`](docs/ramas.md).

## Despliegue

- **Netlify (recomendado):** *Add new site → Import an existing project → GitHub → este repo*, rama de producción `master`.
  Sin repo, se puede arrastrar el sitio ya compilado a `app.netlify.com/drop`.
- **GitHub Pages:** *Settings → Pages → Source: GitHub Actions* (`.github/workflows/deploy.yml`, se activa al hacer push a `master`).
  En el plan gratuito solo funciona con repositorios públicos.
- **Chat con IA en AWS (opcional):** ver [`docs/despliegue.md`](docs/despliegue.md) y `aws/desplegar.sh`.
  Envía los datos del cliente seleccionado a OpenRouter; úsalo **solo con datos sintéticos** o con permiso de la organización.

## Estado

- [x] SQLite con clientes, ventas y TRM, unidos por ID de cliente.
- [x] Ficha 360° con línea de tiempo de compras y ciclo vencido.
- [x] Alertas ordenadas por retraso, exportables a CSV.
- [x] Segmentos frecuente, ocasional y frío; base instalada.
- [x] TRM junto a cada venta (COP y USD) y chequeo de calidad.
- [x] Chat por reglas (sin conexión) y chat con IA opcional (AWS + OpenRouter).
- [x] Prototipo en Figma y demo publicada en Netlify.
- [ ] Leer directamente los CSV/Excel de la empresa en la app (hoy carga el JSON ya calculado). Pendiente para el 21 de noviembre.
- [ ] Tablero de márgenes con el efecto de la TRM y reporte mensual (planificar).

## Calendario de la hackatón

| Fecha | Encuentro |
| --- | --- |
| 14 nov | Comprender y definir: problema, MVP y plan de trabajo |
| 21 nov | Construir y probar: primera versión del MVP |
| 28 nov | Mejorar y presentar: ajustes y pitch final |

## Preguntas abiertas para la organización

1. ¿Qué es el recurso «com»?
2. ¿Qué plataformas se usan y qué formatos o accesos ofrecen (Excel, CSV, API)?
3. ¿Cuántos clientes, transacciones y años de historial existen?
4. ¿Qué tan anonimizados están los datos y qué prohíbe exactamente «no divulgar»?
5. ¿Cómo se definen cliente frío, frecuente y base instalada?
6. ¿Hay un identificador único de cliente entre plataformas (por ejemplo, el NIT)?
7. ¿Qué papel juega la TRM: costos, precios o márgenes?
8. ¿Quién decide y quién usará la solución a diario?

---

Estud-IA es un programa de la Alcaldía de Medellín · Distrito de Ciencia, Tecnología e Innovación.
Opera la Corporación Gilberto Echeverri Mejía, con NODO y la Universidad EAFIT.

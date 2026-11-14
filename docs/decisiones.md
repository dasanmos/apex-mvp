# Decisiones técnicas y supuestos

## Stack

| Pieza | Decisión | Por qué |
| --- | --- | --- |
| Procesamiento | Python (pandas) en Colab o en local | Herramientas gratuitas y conocidas por el equipo. |
| Base de datos | **SQLite** (`data/green.db`) | Un solo archivo, sin servidor ni cuenta. Permite unir tablas con SQL y no expone datos a servicios externos. |
| Interfaz | React + Vite | Se publica como página estática; lee un JSON, sin backend. |
| Datos | **Sintéticos** | La organización no permite divulgar los datos reales. |
| Chat | Reglas en el navegador por defecto; IA opcional con AWS Lambda + OpenRouter | La clave de OpenRouter vive en SSM Parameter Store, nunca en el frontend. La IA solo se activa con datos sintéticos o con permiso de la organización. |
| Hosting | Netlify, Cloudflare Pages o GitHub Pages (gratis) | Es un sitio estático; la URL del chat se configura en `config.json` sin recompilar. |

**Por qué no Firebase ni MySQL por ahora:** requieren un servicio o servidor aparte y el equipo
acordó no usar servicios externos con datos de la empresa. Si más adelante se necesita una base
compartida, Firebase puede usarse **solo con datos sintéticos**.

**Colab:** corre en servidores de Google, así que no cumple «todo en local». Se usa únicamente con
datos sintéticos. Los datos enmascarados reales se procesan en local con `scripts/generar_fichas.py`.

## Reglas de negocio (supuestos del equipo)

| Regla | Valor actual | Dónde cambiarla |
| --- | --- | --- |
| Ciclo habitual de compra | Mediana de días entre compras del cliente | `construir_fichas()` |
| Ciclo vencido | Días sin comprar > ciclo × `FACTOR_CICLO` (1.0) | `FACTOR_CICLO` |
| Cliente frío | Más de 180 días sin comprar | `UMBRAL_FRIO_DIAS` |
| Cliente frecuente | 4 o más compras en 12 meses | `MIN_COMPRAS_FRECUENTE` |
| Base instalada | Dato sintético, definición real pendiente | tabla `clientes` |

## Preguntas abiertas para la organización

1. ¿Qué es el recurso «com»?
2. ¿Qué plataformas se usan y qué formatos o accesos ofrecen (Excel, CSV, API)?
3. ¿Cuántos clientes, transacciones y años de historial existen?
4. ¿Qué tan anonimizados están los datos y qué prohíbe exactamente «no divulgar»?
5. ¿Cómo se definen cliente frío, frecuente y base instalada?
6. ¿Hay un identificador único de cliente entre plataformas (por ejemplo, el NIT)?
7. ¿Qué papel juega la TRM: costos, precios o márgenes?
8. ¿Quién decide y quién usará la solución a diario?

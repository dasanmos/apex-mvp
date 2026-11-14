# Flujo de ramas

| Rama | Para qué sirve |
| --- | --- |
| `master` | Versión estable y presentable. Es la que se publica (Netlify / GitHub Pages). |
| `developer` | Integración del trabajo diario. Todo cambio nuevo llega aquí primero. |
| `feature/<tema>` | Una rama corta por tarea, creada desde `developer`. |

Flujo: `feature/<tema>` → pull request a `developer` → cuando está probado, pull request de `developer` a `master`.
Nunca subas datos reales (ver `.gitignore`).

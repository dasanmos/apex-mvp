# Encuentro 2 · Construcción y pruebas (21 nov 2026)

Borrador para copiar a la bitácora del portal. Los datos son los **sintéticos** del paquete «Recursos de prueba» (no son de Green Services).

## 1. ¿Cómo se llama su MVP?
Ficha 360° Apex · alertas de recompra para Green Services.

## 2. ¿Qué lograron construir hoy?
La app ahora **lee archivos CSV o Excel** (clientes, ventas, productos, TRM y base instalada) directamente en el navegador, sin enviarlos a ningún servidor. Los une por ID de cliente, limpia las ventas (duplicados, anuladas, fechas, cantidades, precios, productos y monedas inválidas), convierte USD a COP con la TRM de cada fecha y muestra la ficha 360°, los segmentos y las alertas de ciclo vencido. Se puede mostrar funcionando cargando los 5 archivos de prueba (120 clientes, 1 407 ventas).

## 3. Pruebas (5–6)
| # | Qué haremos | Qué esperamos | Resultado verificado el 21 nov |
| --- | --- | --- | --- |
| 1 | Cargar los 5 CSV de prueba | La app reconoce cada archivo y arma 120 fichas | Reconoce los 5 archivos; 120 fichas |
| 2 | Cargar el mismo conjunto como un Excel de 5 hojas | Mismo resultado que con CSV | Mismo resultado (81 alertas con corte automático) |
| 3 | Comparar con `Referencia_resumen_clientes.csv` (corte 31-oct, 8 transacciones, 90 días) | Mismas transacciones, última compra, días sin compra e ingreso por cliente | 120 de 120 clientes coinciden |
| 4 | Cargar `ventas_con_incidencias_OPCIONAL.csv` | Detecta las 7 incidencias sembradas y no las suma | Detecta duplicado, CLI999, fecha 2026-02-30, EUR, cantidad -2, precio vacío y PRO99 |
| 5 | Cargar solo `clientes.csv` | Mensaje claro de que falta el archivo de ventas | «Faltan archivos obligatorios: ventas.» |
| 6 | Revisar 3 alertas con el equipo, a mano en Excel | Las alertas coinciden con el cálculo manual | **Pendiente: hacerla en la sesión** |

> Márquenlas como «Realizada» en el portal solo cuando el equipo las haya visto funcionando.

## 4. Mejoras para el próximo encuentro
1. Confirmar con la organización qué es «com», la definición de cliente frío/frecuente/base instalada y el ID único (hoy usamos supuestos).
2. Probar con una muestra enmascarada real, solo en local, y medir cuánto se reduce el tiempo de preparación frente al Excel manual.
3. Segmentación por producto y tablero de márgenes con la TRM (pendiente de plan).

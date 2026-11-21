# Encuentro 2 · Construcción y pruebas (21 nov 2026)

Borrador para copiar a la bitácora del portal. Los datos son los **sintéticos** del paquete «Recursos de prueba» (no son de Green Services).

## 1. ¿Cómo se llama su MVP?
Ficha 360° Apex · alertas de recompra para Green Services.

## 2. ¿Qué lograron construir hoy?
La app ahora **lee archivos CSV o Excel** (clientes, ventas, productos, TRM y base instalada) directamente en el navegador, sin enviarlos a ningún servidor. Los une por ID de cliente, limpia las ventas (duplicados, anuladas, fechas, cantidades, precios, productos y monedas inválidas), convierte USD a COP con la TRM de cada fecha y muestra la ficha 360°, los segmentos y las alertas de ciclo vencido. Se puede mostrar funcionando cargando los 5 archivos de prueba (120 clientes, 1 407 ventas).

## 3. Pruebas (5–6)

> Resultados observados con los datos sintéticos del paquete «Recursos de prueba». Las pruebas 1–5 se corrieron en el entorno de desarrollo; confírmenlas en la página publicada antes de marcarlas como «Realizada». La 6 la hace el equipo.

**Prueba 1** · Cargar a la vez los 5 CSV de prueba (clientes, ventas, productos, TRM y base instalada).
- Esperado: la app reconoce cada archivo y arma 120 fichas.
- Observado: reconoció los 5 archivos por sus encabezados, sin importar el nombre, y armó 120 fichas con 1.407 ventas leídas (36 anuladas excluidas, 1.371 usadas). Dificultad: al principio la página publicada no se actualizó porque Netlify rechazó el despliegue («unrecognized Git contributor»); se resolvió vinculando la cuenta de GitHub.

**Prueba 2** · Cargar los mismos datos como un solo Excel de 5 hojas.
- Esperado: mismo resultado que con los CSV.
- Observado: reconoció las 5 hojas y dio el mismo resultado que los CSV (81 clientes con alerta con el corte automático). Comentario: el corte automático es la última venta (30 oct); con corte 31 oct las alertas cambian, por eso conviene fijar la fecha de corte.

**Prueba 3** · Comparar las fichas con `Referencia_resumen_clientes.csv` del paquete (corte 31 oct, 8 transacciones, 90 días).
- Esperado: mismas transacciones, última compra, días sin compra e ingreso por cliente.
- Observado: coincidieron 120 de 120 clientes en transacciones, última compra, días sin compra e ingreso en COP. Con los umbrales propios del equipo (180 días y 4 compras) los segmentos salen distintos a los de la referencia; son supuestos del equipo, pendientes de confirmar con la organización.

**Prueba 4** · Cargar `ventas_con_incidencias_OPCIONAL.csv` con clientes, productos y TRM.
- Esperado: detecta las incidencias sembradas y no las suma.
- Observado: detectó las 7: 1 venta duplicada, 1 cliente inexistente (CLI999), 1 fecha inválida (2026-02-30), 1 moneda sin tasa (EUR), 1 producto inexistente (PRO99), y 2 valores inválidos (cantidad -2 y precio vacío). Las aísla en «Calidad de datos» y no inventa valores; quedaron 74 de 81 filas usadas.

**Prueba 5** · Cargar solo `clientes.csv`, sin ventas.
- Esperado: mensaje claro de que falta el archivo.
- Observado: mostró «Faltan archivos obligatorios: ventas.» y no rompió la página.

**Prueba 6** · Revisar 3 alertas a mano en Excel.
- Esperado: las 3 alertas coinciden con el cálculo manual (última compra, ciclo habitual y días de retraso).
- Observado: **pendiente: el equipo la hace en la sesión y escribe aquí qué pasó, incluidos errores y comentarios.**

## 4. Mejoras para el próximo encuentro
1. Confirmar con la organización qué es «com», el ID único de cliente y cómo se definen cliente frío, frecuente y base instalada. En las pruebas los segmentos no coincidieron con la referencia del paquete (90 días y 8 compras) porque usamos supuestos propios (180 días y 4 compras).
2. Poder elegir la fecha de corte y los umbrales en la pantalla, y conservar los datos cargados. Hoy el corte es la última venta y, al recargar la página, hay que volver a subir los archivos.
3. Probar con una muestra enmascarada real, solo en local, y medir cuánto se reduce el tiempo de preparación frente al Excel manual. Además, aceptar archivos .xls antiguos (hoy solo .xlsx y CSV).

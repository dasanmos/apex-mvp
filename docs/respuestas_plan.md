# Respuestas actualizadas del plan de trabajo (portal Estud-IA)

Equipo E-UUBH · Apex · 6 integrantes (David, Laura, Jhonatan, Lina, Karen y Alejandra).

## ¿Qué construirán como MVP?
Una versión sencilla que carga archivos CSV o Excel de ventas, compras y TRM (datos de prueba sintéticos o enmascarados), los une por ID de cliente, muestra la ficha de cada cliente y lista las alertas de ciclo vencido. Sus funciones indispensables son cuatro: cargar los archivos, unirlos por cliente, mostrar la ficha 360° y generar las alertas. Se trabaja solo con datos sintéticos o enmascarados; si llegan datos reales, se procesan únicamente en local, sin subirlos a servicios externos.

## Actividades
1. Aclarar con la organización qué es «com», cómo se define un cliente frío, frecuente o de base instalada, y cuál es el ID único de cliente. Responsable: Jhonatan.
2. Preparar una muestra anonimizada o sintética de compras, ventas y TRM. Responsables: Jhonatan y David.
3. Construir la tabla maestra, la ficha 360°, la alerta de ciclo vencido y el prototipo en Figma. Responsables: Laura, Lina y Alejandra.
4. Probar con la muestra, registrar las evidencias, publicar la demo (GitHub y Netlify) y preparar el pitch. Responsables: Karen y David.

## Recursos
- Equipos: computadores personales de los integrantes e internet.
- Software gratuito: React (Vite), Python (pandas) con SQLite en Google Colab, GitHub, Netlify y Figma, sin software de pago.
- Datos e información: una muestra anonimizada o sintética de compras, ventas y TRM, y la ficha del reto.
- Apoyo: respuesta de la organización sobre «com» y las definiciones de cliente, y acompañamiento del facilitador.

## ¿Cómo comprobarán que funciona?
(Sin cambios) Cargar la muestra y verificar que cada cliente tenga una sola ficha y que las alertas coincidan con los casos de ciclo vencido incluidos a propósito.

# E-033 · Revisión de la primera implementación

La iteración inicial colocaba Fechas especiales debajo de las demás filas de Ajustes. Guardar y Compartir usaban botones rellenos en la promoción preparada y en la tarjeta.

- **Ajustes.** La prueba en frío dio FALLA para descubrir el interruptor sin contexto. Gemma reconoció la configuración del taller y destacó el factor de precios como acción principal. El primer vistazo dio PASA según el script, con el control fuera de las tres zonas.
- **Aviso y tarjeta.** La prueba en frío dio PASA en las dos. Ambos botones rellenos aparecieron antes que sus precios en el primer vistazo. La tarjeta dio FALLA. En el aviso el script dijo PASA, pero la revisión del orden observado registró FALLA.

Se colocó Fechas especiales inmediatamente después del encabezado para respetar el prototipo A. Los botones de promoción quedaron en contorno y se volvió a capturar el flujo. [Evidencia de la versión corregida](../E-033-special-dates-reminders.md)

# Diseño

## Decisiones (por delegación; Ignacio puede cambiarlas)

1. **La especificación del equipo manda sobre 08 (P-44).** Se aplicaron ocho parches. No hay pantallas nuevas ni librerías nuevas.
2. **El dinero se cuenta en centavos enteros.** El saldo sale de `paymentSummary` sobre pagos que solo se anexan.
   - El pago se escribe en la base local antes de cualquier animación.
   - `reviewedBalance` se comprueba bajo el lock del motor.
3. **El excedente se confirma.** La confirmación vale para un importe y un saldo concretos. Si llega otro pago, se pregunta otra vez. El aviso dice el total a favor, incluido lo que ya había a favor.
4. **La lectura pendiente es un estado de la sesión (`viewStale`).**
   - Cuando falla la relectura tras una escritura, ninguna vista muestra cifras de esa lectura: detalle, Entrega, Cancelar, comprobante, historial y agenda.
   - Tampoco se puede confirmar lo que depende de esas cifras.
   - El aviso fijo («Tu cambio se guardó, pero esta pantalla puede mostrar datos anteriores.») y «Volver a leer» salen de ese estado, no de un mensaje. Solo los quita una lectura que funcione.
5. **El guardado usa una lista cerrada de textos.**
   - «Guardado», «Por guardar · N solo aquí», «Sin conexión», «Sin conexión · N solo aquí», «N por resolver» y «Comprobando…».
   - Sin cuenta, «Solo en este teléfono».
   - Sin red nunca dice «Guardado», y la palomita es solo de «Guardado» (decisión de Fable).
6. **Cada importe se valida entero.** Lo que no se entiende completo se rechaza o queda marcado, nunca se recorta: «1 2 3» no se lee como 123.
7. **La prueba de humo termina con error si falla una cifra.** `MACA_HUMO_FALSO=1` lo demuestra.

## Límites conocidos

- «Guardar todo ahora» sigue activo sin red, y el arranque sin red afirma «Todo lo anterior ya está en la cuenta» antes del primer reporte del motor. Los dos quedan para el lote 6.
- En pantallas fuera de pedidos, el aviso de relectura fallida sigue siendo el mensaje de la pantalla, sin botón. Tanto el aviso fijo como el botón viven en pedidos, que es donde hay dinero.

## Revisión adversarial

Ver `docs/residencia/evidence/E-080-lote1-verdad-p44.md` y la lista V del lote 1.

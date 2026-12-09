# Retención y anonimización

Implementa #97 (`retention-anonymization`). Cada día, antes del respaldo, el Worker aplica los tres plazos de `setting/global` (D-029 y D-044) como cambios del servidor que los teléfonos reciben al sincronizar:
- borra el nombre, el teléfono y las notas de una clienta sin actividad;
- borra los datos del destinatario y de quien recibió de un pedido entregado o cancelado;
- purga las imágenes de referencia vencidas.

Cada registro anonimizado lleva `anonymizedAt` y conserva folio, fechas, montos, receta, origen y estado. El Worker rechaza que un teléfono vuelva a escribir un dato personal en un registro anonimizado. En la app, una clienta anonimizada se trata como una borrada.

La primera corrida de cada mes escribe además una copia cifrada sin datos personales; se conservan 12. El gate de D-019 sigue: no hay datos personales reales hasta que MACA confirme los plazos. La evidencia va en E-041.

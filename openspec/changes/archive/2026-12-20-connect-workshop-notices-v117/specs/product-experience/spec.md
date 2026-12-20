## ADDED Requirements

### Requirement: Avisos del taller web

La web SHALL mostrar avisos derivados de la sesión autorizada del taller en el diseño Avisos v1.17. La campana SHALL contar los mismos avisos que la lista.

#### Scenario: Resumen y destinos reales

- **WHEN** cambia el día o una operación sincronizada modifica pedidos, pagos, apartados, borradores o fechas
- **THEN** los avisos se vuelven a calcular y la fila abre el destino vigente de la operación.

#### Scenario: Cambio de permiso o sesión

- **WHEN** se retira el permiso de pedidos o de administración, o cambia la cuenta o taller
- **THEN** la bandeja y el contador dejan de presentar los datos del alcance anterior.

#### Scenario: Descartar y volver a mostrar

- **WHEN** la florista descarta un aviso, recarga el mismo navegador y elige «Recuperar avisos descartados»
- **THEN** la lista restaura los avisos vigentes. Un cambio relevante del aviso permite que aparezca de nuevo.

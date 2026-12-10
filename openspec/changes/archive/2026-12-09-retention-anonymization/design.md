## Context

La sección 6 de `docs/residencia/10-data-model.md` define qué se borra y cuándo. El ADR (sección 5.5) pide aplicar la retención como operaciones que emite el servidor, por el camino normal de sincronización. El modelo mental de la florista: una clienta que dejó de comprar sale de su lista; un pedido viejo conserva su folio y su monto para las cuentas. Los plazos los decide MACA (D-029); los de fábrica son los propuestos.

## Goals / Non-Goals

**Objetivo:** aplicar los tres plazos cada día, sin perder lo que el negocio necesita y sin que un dato borrado regrese, más las copias mensuales.

**Fuera:**
- el aviso de privacidad;
- confirmar los plazos con MACA;
- pantallas para ver o cambiar la retención;
- un botón para correrla a mano.

## Decisions

- **D1. Campos personales en el diccionario.** `PERSONAL_FIELDS` en `dictionary.ts`:

  | Entidad | Campos |
  |---|---|
  | `client` | `name`, `phone`, `notes` |
  | `order` | `address`, `addressRefs`, `recipientName`, `recipientPhone`, `cardMessage`, `receiverName`, `receiverRelation`, `imageKeys` |
  | `quote` | `imageKeys` |

  `validateRecord` deja de exigir un campo de esa lista cuando el registro tiene `anonymizedAt`. Así el pedido ya no necesita su excepción propia y la clienta anonimizada sigue siendo válida.
- **D2. `anonymizeFields(entity, fields, at)`.** Quita los campos personales. En el historial de entregas pone `receiverName` y `receiverRelation` en `null`, para que el último evento siga coincidiendo con el pedido. Pone `anonymizedAt`. Es la única forma de anonimizar: la usan la retención y la copia mensual.
- **D3. Cuándo.** Las fechas se comparan con `julianday()` en D1, para no depender del formato del instante.
  - **Pedido:** estado `entregado` con `deliveredAt`, o `cancelado` con `cancelledAt`, anterior a hoy menos `retentionRecipientDays`.
  - **Cotización con imágenes:**
    - `rechazada` o `cancelada`, desde `closedAt`, con `retentionRecipientDays`;
    - `enviada`, desde `sentAt`, y `borrador`, desde `createdAt`, con `retentionOpenQuoteDays`;
    - `aceptada`, cuando su pedido ya está anonimizado.
  - **Clienta:** creada antes de hoy menos `retentionClientMonths`, y sin ningún pedido ni cotización suya o de una ficha fusionada hacia ella (`client_alias`, siguiendo la cadena) que:
    - siga abierto;
    - o se haya creado, enviado o entregado dentro del plazo.

    Contar las cotizaciones recientes es más conservador que «sin compras»: no se borra a una clienta a la que se le está cotizando. Una ficha fusionada se evalúa con su grupo (la principal y todas las fusionadas hacia ella) y se limpia con la misma regla; si no, el duplicado conservaría el nombre y el teléfono para siempre.
- **D4. Solo lo que tiene algo que borrar.**
  - Un pedido se toca siempre: tiene, o pudo tener, datos del destinatario, y queda marcado.
  - Una cotización se toca solo si tiene imágenes.
  - Una clienta, solo si aún tiene nombre.
  - Lo ya anonimizado no se vuelve a tocar, así que una segunda corrida no cambia nada.
- **D5. Cambio del servidor.** Cada registro va en su propio lote:
  - `UPDATE` con la revisión leída, más uno, `last_op_id = retencion-<fecha>-<entidad>-<id>` y `updated_by = 'retencion'`;
  - la guarda `abort_guard`;
  - `change_log` con `actor = 'retencion'`;
  - `seq`.

  Si el registro cambió entre la lectura y el lote, la guarda lo aborta y se intenta otra vez al día siguiente. Los teléfonos lo reciben en su siguiente pull, como cualquier cambio.
- **D6. Imágenes primero.** Antes del lote se borran de KV las `img:<llave>` del registro. Se excluye toda llave que sea `photoKey` de un ramo o `sharePhotoKey`, aunque el diseño ya las copia a una llave nueva (sección 4.3). Si el lote falla después, la imagen ya no está: el registro apunta a una imagen que no existe, que es el lado seguro.
- **D7. Presupuesto.** Workers Free permite 50 consultas por invocación (`db-budget.ts`). Cada paso del Workflow procesa una página de 8 registros:
  - 1 consulta de candidatos;
  - 1 de llaves protegidas, o 2 de fusiones y actividad para las clientas;
  - 4 por registro.

  Son 34 o 35 consultas por página; una prueba lo mide con `countingDb`.

  Lo que no alcance en el día sigue en la corrida siguiente. Hay un tope de 40 páginas por entidad y día.
- **D8. Aislada del respaldo.** La retención corre primero en el Workflow, para que la copia del día ya no tenga lo vencido. Va dentro de un `try`: si sus pasos fallan, escribe `retencion/estado` con `error` y sin contenido, y el respaldo sigue. Sin llave de respaldo, la retención corre igual.
- **D9. Rechazo de datos personales.** En `update`, si el registro tiene `anonymizedAt` y el parche trae un campo personal con valor, el Worker responde `invalid` con `anonymized` y el registro actual. Ningún teléfono puede devolver un dato borrado. Los parches que no tocan campos personales, como las notas de producción, siguen pasando.
- **D10. La app.** `readClient` descarta una ficha con `anonymizedAt`, igual que una fusionada. La lista y la búsqueda no la ofrecen. Donde una cotización o un pedido la referencian, se ve lo mismo que con una clienta borrada. No hay pantallas ni textos nuevos (paso 0 del protocolo 08: se arregla con el dato).
- **D11. Copias mensuales.**
  - Al terminar la copia diaria, si no hay manifiesto `mensual-AAAA-MM` para el mes, el Workflow escribe esa copia con el mismo formato y la misma llave.
  - Cada fila de `records` pasa por `anonymizeFields`. Las lápidas y los registros sin campos personales quedan iguales.
  - La limpieza conserva 30 diarias y 12 mensuales por separado.
  - `isBackupId` acepta `AAAA-MM-DD` y `mensual-AAAA-MM`, así que `respaldo.mjs` las descarga y restaura igual.
- **D12. Tras restaurar.** Una copia anterior trae datos que la retención ya había borrado. Como la regla depende solo de las fechas y de los plazos, la siguiente corrida diaria los vuelve a anonimizar. El runbook 06 lo dice y pide revisar `retencion/estado` al día siguiente.

## Risks / Trade-offs

- **Plazos equivocados.** Borran datos sin vuelta atrás. Las pruebas fijan cada frontera un día antes y un día después. Los valores salen solo de `setting/global`, validado por el diccionario.
- **Conflictos en los teléfonos.** Una edición pendiente sobre un pedido anonimizado llega como conflicto por revisión, o como rechazo `anonymized`. El dato no vuelve, que es lo que se quiere.
- **Una copia restaurada.** Entre la restauración y la siguiente corrida, los datos vencidos vuelven a estar hasta un día.
- **CPU.** Anonimizar 500 filas en la copia mensual cuesta más CPU que copiarlas. Se mide en el primer despliegue con llave (#65), igual que la copia diaria.

## Revisión adversarial

**Revisores externos.** El 9 de diciembre de 2026 se intentó con tres revisores externos y los tres estaban sin cupo:
- Codex, hasta el 10 de diciembre a la 01:57;
- OpenCode Go (kimi), por el límite semanal;
- el modelo gratuito big-pickle.

El modelo local de LM Studio estaba ocupado por otro agente. La revisión la hizo Claude sobre el diff `dfc5751..HEAD`, con las dos mitades. La revisión independiente de Codex queda pendiente para antes de fusionar el PR.

| Clase | Hallazgo | Resultado |
|---|---|---|
| Minor | Restar meses con `setUTCMonth` se desborda al final del mes: el 31 de marzo menos un mes daba el 3 de marzo, y una clienta quedaba lista hasta 3 días antes | Corregido: se recorta al último día del mes, con prueba |
| Minor | El runbook no decía que un Time Travel también trae de vuelta lo anonimizado hasta la siguiente corrida | Corregido en el runbook 06 |
| Minor (aceptado) | Algunos textos libres pueden mencionar a una persona: `title`, `description`, `notes` del pedido, motivos de `stateHistory` y `ruleOverrides`, nota de un pago | Aceptado. La sección 6 define la lista y esos campos son de producción. MACA confirma la lista junto con los plazos |
| Minor (aceptado) | La imagen se borra antes del lote. Si la guarda lo aborta, el registro apunta a una imagen que ya no existe hasta la siguiente corrida | Aceptado: es el lado seguro para la privacidad (D6) |
| Minor (aceptado) | Un dispositivo vinculado puede cambiar los plazos de `setting/global` por sincronización. Ninguna pantalla los escribe, y el diccionario los limita a 1–240 meses y 1–3650 días | Aceptado. Un cambio de plazos con pantalla pasa por el protocolo 08 y por MACA |
| Minor (aceptado) | Una cotización `aceptada` sin pedido nunca pierde sus imágenes | Aceptado: no debería existir, porque aceptar crea el pedido |
| Question (aceptada) | Las copias que el teléfono guardó antes de sincronizar (caché de imágenes, pendientes) | Fuera de alcance. El registro se reemplaza en el siguiente pull; la caché de imágenes del sistema expira sola |
| Diseño | No hay pantallas, textos ni elementos nuevos. Una clienta anonimizada se ve como una borrada: «Para: Sin asignar» en la cotización, solo el folio en el pedido y ninguna línea «Recibe…» ni dirección vacía (`QuoteFlow`, `OrderDetail`, `OrdersScreen`) | PASS: el paso 0 del protocolo 08 se resuelve con el dato. La prueba de primer vistazo no aplica, porque no hay pantalla nueva |

**Resultado:** cero Blockers y cero Majors.

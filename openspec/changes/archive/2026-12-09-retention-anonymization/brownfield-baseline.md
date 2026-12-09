# Línea base: retención y anonimización (#97)

Corte de partida: `dfc5751` (`main`, tras fusionar #64 en el PR #207). Pre-propose con 13/13 PASS en #97.

## Estado previo en el código

1. **Diccionario (`shared/src/domain/dictionary.ts`):**
   - `anonymizedAt` existe en `client`, `quote` y `order` y está en `SERVER_ONLY_FIELDS`;
   - solo el pedido deja de exigir `address`, `receiverName` y `receiverRelation` con `anonymizedAt`;
   - `client.name` sigue obligatorio;
   - no hay lista de campos personales.
2. **Plazos (`shared/src/domain/seed.ts`):** `retentionClientMonths` 24, `retentionRecipientDays` 30 y `retentionOpenQuoteDays` 90, validados de 1 a 240 meses y de 1 a 3650 días.
3. **Servidor:**
   - nada lee los plazos ni escribe `anonymizedAt`;
   - el borrado de una clienta escribe `erasure/` en KV y deja una lápida (`sync.ts`);
   - las imágenes viven en KV como `img:<llave>` (`images.ts`).
4. **Respaldo (`backup.ts`):** un Workflow diario con 30 copias completas, sin copias mensuales.
5. **App (`quote/repository.ts`, `readClient`):** descarta las fichas inválidas o con `mergedInto`. Una ficha sin nombre sería inválida y desaparecería sin explicación.
6. **Historial de entregas:** cada evento guarda `receiverName` y `receiverRelation`, y el diccionario exige que el último evento coincida con los campos del pedido.

## Documentos

- `docs/residencia/10-data-model.md`, sección 6, tiene la tabla de qué se borra y cuándo.
- El ADR (sección 5.5) pide la retención como operaciones del servidor y 12 copias mensuales sin columnas personales.

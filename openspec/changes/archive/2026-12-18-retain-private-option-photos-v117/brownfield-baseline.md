# Base de trabajo

La receta de una opción admite una clave de foto privada y el formato interno la codifica. La proyección del borrador v1.17 rechaza cualquier clave. La cola de imágenes, la retención y el respaldo identifican las referencias por imageKeys. Para conservar fotos privadas por opción hace falta concordancia entre estas dos representaciones, sin autorizar una imagen pública.

[quote-draft117.ts](../../../../product/shared/src/domain/quote-draft117.ts), [paired-quote117.ts](../../../../product/shared/src/domain/paired-quote117.ts), [quote-details117.ts](../../../../product/shared/src/domain/quote-details117.ts), [dictionary.ts](../../../../product/shared/src/domain/dictionary.ts), [retention.ts](../../../../product/shared/src/protocol/retention.ts), [saveEditor117.ts](../../../../product/app/src/quote/saveEditor117.ts), [sync.ts](../../../../product/server/src/sync.ts).

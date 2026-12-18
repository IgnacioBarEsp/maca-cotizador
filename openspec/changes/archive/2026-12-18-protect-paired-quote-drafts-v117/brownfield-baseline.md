# Base de trabajo

El protocolo ya protege quote mediante revisiones y una cadena de operaciones. El escritor previo solo reconoce una receta. #492 representa dos recetas en un único valor privado de 16 KiB y #494 conserva motivos opcionales. Se necesita una única escritura protegida por taller sin permitir que un editor anterior borre la otra opción.

[10-data-model.md](../../../../docs/residencia/10-data-model.md), [quote-draft117.ts](../../../../product/shared/src/domain/quote-draft117.ts), [dictionary.ts](../../../../product/shared/src/domain/dictionary.ts), [engine.ts](../../../../product/shared/src/protocol/engine.ts), [repository.ts](../../../../product/app/src/quote/repository.ts), [sync.ts](../../../../product/server/src/sync.ts), [retention.ts](../../../../product/server/src/retention.ts), [backup.ts](../../../../product/server/src/backup.ts).

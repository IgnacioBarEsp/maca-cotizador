# Base de trabajo

El borrador de #488 conserva hasta dos opciones solo en memoria. El escritor actual de cotizaciones guarda una receta por registro protegido. optionGroupId no garantiza una escritura atómica entre dos registros y el diccionario limita el tamaño de cada campo. Hace falta una representación privada y acotada que recupere la pareja completa o rechace el conjunto antes de tocar el almacenamiento.

[quote-options117.ts](../../../../product/shared/src/domain/quote-options117.ts), [recipe-edit117.ts](../../../../product/shared/src/domain/recipe-edit117.ts), [editor-price117.ts](../../../../product/shared/src/domain/editor-price117.ts), [dictionary.ts](../../../../product/shared/src/domain/dictionary.ts), [types.ts](../../../../product/shared/src/protocol/types.ts), [repository.ts](../../../../product/app/src/quote/repository.ts), [10-data-model.md](../../../../docs/residencia/10-data-model.md).

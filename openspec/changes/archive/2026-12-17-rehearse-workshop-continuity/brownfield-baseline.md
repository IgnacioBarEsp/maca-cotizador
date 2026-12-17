# Línea base

En 110c1339 la app separa QA y producción pero no distingue talleres en el paquete. La entrada aislada verifica D1, KV y proyecto solo en HTTP. El respaldo anterior carece de comprobación de destino por taller. El importador v1 compara nombres. #177 depende de variantes de #176 para la carga definitiva.

- `product/app/app.config.js`
- `product/app/src/shell/useSession.ts`
- `product/server/src/backup.ts`
- `product/server/src/backup-format.ts`
- `product/shared/src/domain/catalog-package.ts`
- `docs/residencia/evidence/E-443-acceso-taller.md`

Sin cambios de esquema. La autorización del operador no se presupone para datos reales. Solo preparación y laboratorio. La copia cubre las tablas de D1. KV de imágenes y su historial de borrado permanecen vinculados al taller original.

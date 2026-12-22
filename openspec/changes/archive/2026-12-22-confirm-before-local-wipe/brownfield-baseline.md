# Línea base (origin/main fbfbc60a)

- `product/app/src/shell/accountLink.ts`, `planLink`: «A phone in local mode holds fictitious data only»; sin `deviceId` siempre devuelve `first-link` sin `park`.
- `switchAccount` → `finishSwitch` → `store.wipe`: borra registros, cola y fotos; no hay copia aparte para el modo sin cuenta.
- `product/app/src/ui/accountCopy.ts`, `ACCESS_HELP.entrar`: la única señal es «N cambios están solo en este teléfono; al entrar, se reemplazan…», sin conteo por tipo ni confirmación. La bienvenida (`FirstRunWelcome.tsx`) no dice nada.
- Desde P-31 y P-32 el modo sin cuenta es una forma real de trabajar, así que el supuesto de «datos ficticios» ya no es verdad.

Deriva registrada: el comentario de `planLink` y el requisito «Switching account keeps unsent work» de `product-foundation` cubrían solo el cambio entre dos cuentas.

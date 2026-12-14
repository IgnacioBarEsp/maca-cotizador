# Línea base

- `main` en el momento del corte (rama `nube/cuentas-roles`): el Worker vincula un teléfono solo si el `uid` está en `allowlist` (`requireLinkable` en `auth.ts`); no hay roles: todo teléfono vinculado escribe todo.
- La app no crea cuentas: la guía 07 §10 dice que el registro con correo de Firebase queda apagado y que Ignacio da de alta con `alta-cuenta`.
- «Tu cuenta y este teléfono» mezcla la cuenta y el estado del teléfono; no hay «Cerrar sesión» (solo cambiar de cuenta, P-13) ni «Borrar mi cuenta».
- «Fechas especiales» es la última fila de Ajustes; Preferencias resume vibración y avisos.
- Deriva encontrada: ninguna en el código tocado. `nube/produccion-piloto` no se toca (otro hilo).

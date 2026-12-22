# E-078 — Cuenta y Guardado y avisos, P-25

[#174](https://github.com/IgnacioBarEsp/maca-cotizador/issues/174) · change [separate-account-and-saving-status](../../../openspec/changes/archive/2026-12-22-separate-account-and-saving-status/TLDR.md) · rama `nube/cuenta-174` · nube, 14 de diciembre de 2026. Solo datos ficticios (D-031).

## Qué se hizo

- Ajustes con dos filas: «Cuenta» (nombre y rol) y «Guardado y avisos» (estado en una línea: «Todo guardado · hora», «Sin conexión · N en espera», «N cambio con conflicto»). Sin el banner «Hay un aviso en «Cuenta».».
- «Guardado y avisos»: estado, «Guardar todo ahora», lo perdido al restaurar, avisos y conflictos; sin cuenta, una fila lleva a «Cuenta».
- «Cuenta»: «Cambiar contraseña ›» aparte; «Borrar mi cuenta…» más aparte; «Aviso de privacidad ↗» al final solo con `EXPO_PUBLIC_PRIVACY_URL` https.
- «Cambiar contraseña»: vista completa con «Mostrar», errores bajo su campo, «Guardando…» y «Contraseña cambiada.».

## Resultado en la nube

| Revisión | Resultado |
|---|---|
| App `tsc` | PASS |
| App vitest | PASS 1139 de 1139 (92 archivos) |
| App `node --test` de scripts | PASS 17 de 17 |
| `openspec:validate` | PASS 21 de 21 |
| `sdd:ready:propose -- --issue 174` | FAIL `github.issue`: `gh` usa GraphQL, bloqueado en la nube. El issue se leyó por REST: abierto, con su bloque pre-propose. |
| Recorridos `test-account-roles`, `test-account-switch`, `test-settings-routes` | SKIP: la nube no tiene navegador y no se pudo instalar uno. Scripts actualizados para la ruta nueva. |
| Capturas 360 × 800 al 100 % y 200 % | SKIP por la misma razón. |
| Android, lector de pantalla | SKIP: van con el lote de #254. |

## Revisión visual

| Revisión visual | Respuesta |
|---|---|
| Elegido por delegación | P-25 B, pulida como B-R2 (CX-174R2, con crítica de Gemini). |
| Huecos y acciones lejos | No. Cuenta queda corta; Guardado y avisos tiene su acción arriba. El estado se ve al entrar a Ajustes. |
| Patrón fuera de su alcance | Sí, local: «Cambiar contraseña» es vista completa y no hoja (regla 9), por el teclado, tres errores y el 200 %. Registrado en P-25. |
| Un símbolo, dos significados | No. «›» solo navega y «↗» solo dice que se abre afuera. |
| Familia | La de Preferencias y Ayuda: filas con serif sobre el crema. |

## Límites conocidos

- La sesión no guarda el idToken nuevo: no tiene dónde, porque guarda con la credencial del dispositivo. Se comprueba el uid antes y después del cambio. Pregunta abierta para Orquestador en el [diseño](../../../openspec/changes/archive/2026-12-22-separate-account-and-saving-status/design.md).
- `pilot-invitation-route`: aprobado en #174 (evidencia PR #294). `approved-privacy-notice`: gate manual de Ignacio fuera de este change (nota en #174, 14 de diciembre de 2026).

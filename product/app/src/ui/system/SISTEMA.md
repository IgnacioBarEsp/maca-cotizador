# Sistema de la app (#416)

Para quien adapte Pedidos, Catálogo, Clientas y Ajustes (F5). Primero lo conocido y bien hecho; nada inventado.

## Navegación (`src/nav`)

- Cuatro pestañas: Hoy, Pedidos, Catálogo, Clientas. Ajustes se abre con el engrane de Hoy.
- Una pantalla nueva: su ruta en `routes.ts`, su `…Route` en `Navigator.tsx`. Se abre con `navigation.navigate`.
- «‹» siempre dice la pantalla de abajo: `useBackLabel(route.key)`. No escribas el nombre a mano.
- Android «atrás»: `useBack` dentro de la pantalla para cerrar lo suyo (una hoja, un paso). Lo demás lo hace la navegación.
- Si salir pierde algo escrito, `usePreventRemove` y una hoja: `LeaveSheet` si se puede guardar ahí mismo (la ficha de un ramo), `ConfirmSheet` si no.
- Cambiar de pestaña no desmonta la pantalla. Cambiar de cuenta empieza todo de nuevo.

## Estilo (`tokens.ts`)

| Qué | Regla |
| --- | --- |
| Letra | Cinco tamaños: 30, 22, 17, 15, 13. Serif solo en `screenTitle`, `cardTitle` y `bouquetName` |
| Dinero | `t.money` en el `<Text>` de la cifra; los números miden lo mismo y no brincan |
| Azul (`primary`, `link`) | Solo lo que se toca |
| Rojo (`terracota`) | Solo atrasado o error |
| Verde (`salvia`) | Solo pagado o entregado |
| Oro (`brand`) | Solo la marca y la tarjeta de la clienta |
| Esquinas | Una: `radii.card` (12) |
| Foto | Vertical 4:5. Sin foto, la caja de `PhotoFrame`; nunca un dibujo |

Un solo botón lleno por pantalla, abajo. Los demás son de texto.

## Piezas

| Pieza | Para qué |
| --- | --- |
| `SystemButton` | Se hunde al tocar. `haptic` solo en enviar, apartar, cobrar y entregar |
| `ActionFooter` | Pie con importe y el botón lleno |
| `SystemField`, `AmountField`, `SystemSearch` | Escribir |
| `CredentialField` | Correo, nombre o contraseña para entrar, con «Ver» y el llenado del teléfono |
| `ListRow` | Renglón de lista; `leading={<PhotoFrame size="mini" />}` para la foto |
| `PhotoCard` | Ramo con foto, nombre y precio |
| `SystemSheet`, `ConfirmSheet` | Hoja que sube y se cierra arrastrando |
| `LeaveSheet` | Salir de una ficha con cambios: «Guardar», «Descartar» y «Seguir editando» |
| `Tabs` | Dos o tres vistas de una misma pantalla, como «Ramos» · «Flores e insumos» |
| `CalendarPicker` | Elegir un día: cuenta de pedidos y días sin envío en gris |
| `DayChips` | «Hoy · Ayer · Otro día» |
| `Chip`, `Segmented`, `Switch`, `Stepper` | Elegir y contar |

## Movimiento

Pantalla: la del sistema; en la web, 280 ms. Pestaña: fundido de 150 ms. Toque: 100 ms. Todo respeta «Reducir movimiento»
con `useSystem().reduced`.

## Mínimos

Contraste 4.5:1, toque de 48 y texto que crece al doble sin cortarse. Las pruebas de `src/ui/system` los miden.

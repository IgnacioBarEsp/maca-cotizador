# Diseño

## Qué protegía la clave

- **Web:** cifraba de verdad los datos locales. La llave salía de la clave y vivía solo en memoria; una copia del perfil del navegador era ilegible sin la clave. Olvidarla borraba lo de este navegador.
- **Teléfono:** no hay clave; la huella o el PIN solo tapan la pantalla. Los datos ya están cifrados con SQLCipher y una llave en SecureStore, con o sin la opción.

## Llaves en la web

| Estado | Almacén `maca-llave` | Al abrir |
|---|---|---|
| Apagada (por defecto) | `device`: los 32 bytes de la llave de datos | Abre directo |
| Encendida (nueva) | `lock`: sal, iteraciones, valor de control y la llave de datos cifrada con la llave de la clave (`wrapped`) | Pide la clave |
| Encendida (de antes) | `lock` sin `wrapped`: la llave de la clave cifra los datos | Pide la clave |

- Activar: la clave envuelve la misma llave de datos y `device` se borra, en una sola transacción.
- Quitar: la clave actual descifra la llave (en la forma antigua se deriva exportable) y vuelve a `device`, en una sola transacción.
- Ningún registro se re-cifra: no hay estado a medias que pierda datos.

## Migración

- Web: un navegador con `lock` arranca con la opción encendida. Uno sin nada crea `device` y empieza vacío, como antes.
- Teléfono: `maca-maxima-seguridad` en SecureStore. Si falta, vale encendida cuando la base ya existía y apagada en una instalación nueva.

## Riesgos

- **Apagada:** quien abra ese navegador o ese teléfono desbloqueado ve precios y clientas. Una copia del perfil del navegador trae la llave junto a los datos. La protección pasa a ser la sesión de la computadora o el bloqueo del teléfono. La hoja de «Quitar la clave» lo dice.
- **Llave cruda en el navegador:** con la opción apagada, los 32 bytes de la llave de datos viven sin envolver en IndexedDB (`maca-llave`, entrada `device`). Cualquier script que corra en el mismo origen (un XSS) puede leerla junto con los datos; la defensa es no tener XSS (sin HTML de terceros ni `eval`), no la llave.
- **Borrado no inmediato en disco:** al activar la opción, `device` se borra en la misma transacción que escribe `lock`, pero el motor del navegador puede dejar esos bytes en el disco hasta compactar su base. Quien copie el perfil justo después podría recuperarlos; la protección completa llega cuando el navegador compacta, o al crear la clave en un navegador nuevo.
- **Pestaña bloqueada y clave quitada en otra ventana (revisión M1 de #337):** verificar la clave nunca crea un llavero; si ya no hay clave, la pantalla bloqueada lee otra vez el estado y abre sin clave, como pidió la dueña.
- **Navegador compartido:** se recomienda activarla; la opción está a un toque en Preferencias.
- **Clave olvidada con la opción encendida:** igual que antes, se borra lo de este navegador; ahora la bienvenida ofrece también «Entrar sin clave».

## Rollback

Revertir el PR. La versión anterior no lee `device` ni `wrapped`: un navegador sin clave, o con una clave creada en esta versión, volvería a la bienvenida y tendría que usar «Olvidé mi clave», que borra lo de este navegador. Los navegadores con la clave de antes siguen abriendo. Por eso, antes de revertir, se envía todo lo pendiente y después se entra otra vez con la cuenta.

## Revisión visual

P-30 en la [galería](../../../../docs/residencia/ux/11-galeria.md). Elegido por delegación: A.

1. ¿Huecos muertos o acciones lejos? No: el interruptor vive con las otras opciones del teléfono y la hoja nace abajo.
2. ¿Patrón fuera de alcance? No: hoja corta para capturar 1 o 2 datos; botón de contorno, única acción de la hoja.
3. ¿Símbolo con dos significados? No.
4. ¿Misma familia que Clientes y Precios? Sí: mismas filas de Preferencias y la hoja de Fechas especiales.

## Revisión adversarial

Pendiente de una silla distinta en contexto limpio (código y diseño).

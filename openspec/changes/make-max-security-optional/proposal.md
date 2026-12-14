# Propuesta: Máxima seguridad opcional

Issue [#336](https://github.com/IgnacioBarEsp/maca-cotizador/issues/336). Resumen en [TLDR](TLDR.md).

## Por qué

La clave obligatoria al abrir y el bloqueo de 5 minutos estorban en la prueba con MACA. Ignacio pidió que sean una
opción en Ajustes que ellas activen o no, apagada por defecto. Esto ajusta D-020 (PIN o biometría para abrir) con
D-062.

## Qué cambia

- `product-foundation`: el requisito «Encrypted, locked and linked app» deja la clave y el bloqueo detrás de «Máxima seguridad».
- Web: llave de datos aleatoria guardada en el navegador con la opción apagada; con la opción encendida, la clave la envuelve.
- Teléfono: la opción decide si se pide huella o PIN al abrir y tras 5 minutos fuera; SQLCipher no cambia.
- Preferencias: interruptor «Máxima seguridad» y hoja corta (P-30, variante A).
- Bienvenida tras «Olvidé mi clave»: además de crear clave, «Entrar sin clave».

## Superficies

`ui`, `auth-security`, `documentation`.

## No objetivos

Cambiar SQLCipher, la regla de fuerza de la clave, Fechas especiales o los botones del modo sin cuenta.

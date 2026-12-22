# Diseño

Galería P-32, ronda 2. La elige la delegación después de la crítica externa de Gemini (AG-32).

- **Cuándo se ve.** Con el almacén abierto, sin `linkedCode` y sin `welcomeSeen = si` en el meta. Mientras el meta carga, se muestra «Abriendo MACA…» y las pestañas no parpadean. Un teléfono que ya tenía cuenta no la ve nunca.
- **Entrar.** Usa `api.link`, el mismo camino que Ajustes › Cuenta. Al entrar, `finishWelcome` guarda las dos marcas y activa el aviso. Si `link` falla, el error va bajo «Entrar».
- **Rescate.** `accounts:sendOobCode` con `PASSWORD_RESET`. `EMAIL_NOT_FOUND` responde igual que un envío correcto, para no decir qué correos existen.
- **Teclado.** Con el formulario abierto, la banda del logo se pliega a 48 px y la línea y el moño se ocultan.
- **Ventana ancha.** De 720 px en adelante, la bienvenida es una columna centrada de 460 px.
- **Animaciones.** El moño se traza con `GoldDrawing draw`. Con Animaciones Reducidas aparece completo (`useTrace`).

## Riesgos

- **Enumeración de correos:** se mitiga con la misma respuesta para todos.
- **Abuso del envío:** lo limita Firebase (`RESET_PASSWORD_EXCEED_LIMIT`).
- **Un teléfono sin cuenta que ya tenía datos:** ve la bienvenida una vez. No pierde nada, porque «Usar sin cuenta» entra igual.

## Rollback

Revertir el PR. Las marcas del meta quedan sin uso y no hay esquema de servidor.

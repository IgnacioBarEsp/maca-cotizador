# Crítica externa · P-37 (#352) · Tutoriales cortos por pantalla

## 1. Tabla «dónde sí y dónde no»

- **Major — `14 Ficha de la clienta · Club Florece` mete un tutorial donde basta un dato:** No hay cuenta mental que calcular; si «Juntar 8» no dice qué gana la clienta, falla el paso 0 y la regla 8 de `08` («se explica con un dato»).
  Arreglo: Escribir el beneficio de forma permanente en la propia tarjeta (ej. «3 de 8 pedidos para su regalo») y quitar Club Florece de los tutoriales y de «Volver a ver».
- **Major — `20 Precios y descuentos, con Calcular porcentaje` deja sin cubrir `Normal (costo × 2.60)` y `Calcular porcentaje ›` en las capturas:** La tabla promete cubrir ambos, pero el prototipo (`ronda1-b2.png`, `ronda1-b3.png`) salta directo al descuento de `Mayoreo` dando por sabido de dónde salió `$780` y no explica el cálculo inverso de `Calcular porcentaje ›`.
  Arreglo: Guiar primero sobre `Normal` (o explicitar siempre de dónde nace `$780` antes del descuento) y asegurar que `Calcular porcentaje ›` se explique con su propio dato vivo al abrirse.
- **Question — `04 Por presupuesto` cuando deje de estar «Muy pronto»:** Partir del tope de gasto de la clienta para saber cuántos tallos caben sin perder margen sí involucra una cuenta mental inversa.
  Arreglo: Comprobar al activar #04 que el saldo vivo («Te quedan $X en flores para ganar $Y») baste sin aviso antes de cerrarle la puerta a un tutorial de un paso.

## 2. Comparación entre B, A y C

**B enseña mejor que A y que C** porque parte del modelo mental de la florista (aprender tocando su propio ramo con un único `Notice` temporal, coherente con `firstTip` de P-32 en `HomeScreen.tsx`). **A** (`ronda1-a.png`) exige lectura pasiva, usa números dorados fuera del papel del token `gold` (regla 5) y deja una fila de ayuda permanente (regla 8). **C** (`ronda1-c.png`) oculta la explicación tras un `?` sin palabra (regla 6) y usa una hoja corta para leer tapando la tabla que explica (tabla 3 y regla 10); su desglose solo sirve dentro de `Ayuda › Cómo sale el precio`. No se requiere otra estructura distinta de B, sino corregir los desfases entre `ronda1.md` y el prototipo.

## 3. Textos de los tres pasos de B (palabras de florista)

- **Blocker — El paso 1 no aparece en `ronda1-b1.png` ni en `?v=b1`:** `ronda1.md` promete el aviso inicial con «Ahora no», pero `prototipo-tutoriales.html` renderiza `slot('')` vacío, dejando a la florista sin invitación para tocar una fila ni opción de omitir.
  Arreglo: Mostrar desde `b1` el `Notice` inicial sin primera persona —«Toca Normal o Mayoreo para ver cómo sale el precio con tu ramo»— acompañado de la acción «Ahora no».
- **Major — Notación de factor/porcentaje y ambigüedad de «la regla» en el paso 2:** `ronda1.md` señala que la florista no piensa en factores ni porcentajes, pero el paso 2 usa fórmulas secas (`$300 × 2.60 = $780` o `$780 al 69 % = $538`) y llama «la regla» al control deslizable, confundiéndose con «tus reglas de precios».
  Arreglo: Traducir a costo, precio y ganancia libre: en Normal, «Te cuesta $300 y lo das en $780: te quedan $480 libres. Desliza abajo para cambiarlo»; en Mayoreo, «De $780 bajas 31 % y lo das en $538: te quedan $238 libres. Desliza abajo para cambiarlo».
- **Minor — Línea de ayuda repetida en el paso 3 de `ronda1.md`:** «Guarda o descarta abajo» repite los botones visibles `Guardar precios` y `Descartar cambios` (regla 8), mientras que `ronda1-b3.png` sí lo limpia pero omite el efecto cascada cuando se mueve `Normal`.
  Arreglo: Usar «Queda en $840 y te quedan $540 libres; Mayoreo y Promoción se ajustan solos» al editar Normal, y «Queda en $585 y te quedan $285 libres» al editar un descuento, con «Entendido».

## 4. Las cuatro preguntas de `08` sobre B (incluido `ronda1-b2-200.png`)

1. **¿Huecos muertos o acciones lejos de lo que mueven?**
   - **Blocker — Aviso lejos de la regla graduada y recorte severo al 200 % (`ronda1-b2.png`, `ronda1-b2-200.png`):** A diferencia de lo que afirma `ronda1.md` (línea 62), el prototipo coloca el aviso arriba bajo «Cambiar», separado por toda la tabla del control que pide mover; al **200 % (`ronda1-b2-200.png`)** la fila activa «Mayoreo $538» queda cortada a la mitad (se pierden `al 69 % −31 %` y `ganas $238`) y la regla graduada desaparece bajo el pliegue.
     Arreglo: Ubicar el `Notice` justo entre la fila seleccionada y la regla graduada para que fila, explicación y control compartan foco visual también al 200 %.
2. **¿Algún patrón está fuera de su alcance?**
   - **Major — `Hoja corta` para elegir/navegar (`ronda1-bramo.png`) y `Foto del ramo arriba` decorativa (`ronda1-b1..b3.png`):** `ronda1-bramo.png` abre una hoja con 5 ramos y el enlace «Ver todos tus ramos» (la tabla 3 prohíbe usar hoja corta para navegar y la limita a capturar 2–4 datos, contradiciendo además «abre en su lugar» de `ronda1.md`); asimismo, la tabla 3 prohíbe `Foto del ramo arriba` fuera del detalle de ramo o pedido, y el contenedor `.stage` la aplasta como acordeón cuando entra el aviso.
     Arreglo: Quitar la foto decorativa en Precios y desplegar hasta 5 ramos con fila de check en línea bajo «Cambiar», sin hoja corta ni enlace de navegación.
   - **Minor — Negritas en el contenido (`ronda1-b2.png`, `ronda1-b3.png`):** El aviso resalta cifras con `<b>`, rompiendo la regla 3 («Sin negritas en el contenido»).
     Arreglo: Renderizar todo el cuerpo del `Notice` en `body` regular sin negritas.
3. **¿Algún símbolo significa dos cosas?**
   - **Minor — Filo lateral gris en vez del dorado de `Notice` (`ronda1-b2.png`, `ronda1-b3.png`):** El prototipo aplica `.notice.line` (`#D9DAD7`) en lugar del borde `gold` (`#C9A227`) del componente `Notice` de la app citado en `ronda1.md`.
     Arreglo: Reutilizar el componente `Notice` existente con su filo `gold` para mantener un solo significado visual.
4. **¿Se siente de la misma familia que Clientes y Precios y descuentos?**
   - **Question — Barra de pestañas sin escalar al 200 % en el prototipo (`ronda1-b2-200.png`):** La jerarquía serif/sans sí es de la casa, pero `.tabs` en el HTML quedó fijo en `11px` sin multiplicar por `--z`, dando más alto útil artificial que la app real al 200 %.
     Arreglo: Verificar el encuadre al 200 % directamente en Expo con la barra inferior real antes de cerrar la implementación.

## 5. Riesgos con Animaciones Reducidas, lector de pantalla y uso sin cuenta

- **Blocker — Robo de foco en lector de pantalla al ajustar la regla (`prototipo-tutoriales.html`):** Combinar `role="status" aria-live="polite"` con `.focus()` sobre el aviso duplica el anuncio al seleccionar una fila y, en el paso 3, arranca el foco de TalkBack/VoiceOver fuera de la regla graduada en el primer movimiento, impidiendo seguir deslizándola.
  Arreglo: Eliminar el `.focus()` programático hacia el aviso, exponer la regla como `adjustable` (`increment`/`decrement`) y anunciar el nuevo precio mediante región viva `polite` solo al soltar el ajuste.
- **Major — Pérdida del tutorial completo al pasar de uso sin cuenta a sesión con cuenta (`firstRun.ts`, `ronda1.md`):** Sin cuenta (`!linkedCode`), un teléfono nuevo no tiene ramos propios ni permite editar Precios (no hay paso 3); si esa vista de solo lectura marca el tutorial como visto —o si se copia por error la guarda `!linkedCode` de `welcomeIsOpen`—, la florista nunca verá el paso interactivo cuando inicie sesión con sus ramos.
  Arreglo: Activar el tutorial automático solo cuando Precios sea editable y `firstTip` ya no esté pendiente (permitiendo verlo antes únicamente desde `Ayuda › Volver a ver` sin consumir la marca editable).
- **Minor — Auto-scroll `reveal` y cambio brusco de altura con Animaciones Reducidas:** El encogimiento de la foto en `.stage` y un desplazamiento animado al 200 % contradicen la preferencia de reducir movimiento.
  Arreglo: Sin la foto que cambia de altura, usar desplazamiento instantáneo (`animated: false`) cuando Animaciones Reducidas esté activo.

**Veredicto:** «B con cambios»

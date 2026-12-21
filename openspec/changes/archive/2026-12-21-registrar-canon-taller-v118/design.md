# Diseño: documento del canon v1.18

## Contexto

El HTML final v1.18 es el diseño elegido por Ignacio el 21 de diciembre de 2026 para la Web y manda sobre lo desplegado, v1.17, las guías y las alternativas en alcance WEB. Es un entregable privado: no se adjunta ni se enlaza desde Git. v1.17 sigue siendo la línea base de lo construido y hay piezas en tránsito que no deben confundirse con canon nuevo.

## Objetivos / No objetivos

**Objetivos**

- Dejar una sola lectura en [08](../../../../docs/residencia/ux/08-protocolo-de-diseno.md): v1.18 manda en Web; v1.17 es base; piezas en tránsito quedan acotadas.
- Sustituir D-046 para WEB con D-064 (no mera precisión), preservar D-045 como historia y acotar D-047.
- Añadir P-134 en [11](../../../../docs/residencia/ux/11-galeria.md) con la variante exacta v1.18 y fuente privada sin enlaces ni rutas privadas.
- Alinear README y descartadas sin borrar historia.

**No objetivos**

- No programar ni modificar producto, tokens de `theme.ts`, pruebas de producto, configuración, roster ni otras ramas.
- No copiar el canon completo ni adjuntar entregables privados.
- No abrir variantes nuevas ni cambiar la política de producto; los recados ya viven resumidos en #596.
- No archivar, commitear, publicar ni editar GitHub en esta fase.

## Decisiones

1. **D-064 sustituye D-046 para WEB.** La nueva decisión declara v1.18 como referencia web y de comportamiento, que manda sobre lo desplegado, v1.17, las guías y las alternativas en alcance WEB; v1.17 como línea base y piezas en tránsito. D-046 queda sustituida para WEB (no mera precisión) y D-047 acotada a su alcance móvil/original; 08 y D-064 rigen el movimiento web. D-045 permanece intacta como antecedente sustituido por #216.
2. **Scope de 08 sin duplicar canon.** Se añade un bloque breve de alcance al inicio y se ajustan solo las secciones existentes afectadas: selección/patrones, estados v1.18 frente al legado P-53, folio de consulta pública, hojas y foco, vacíos, iconografía, anchos y escritorio, rejilla de 4 px y escala tipográfica de 9 pasos separadas del radio de control de 4 px, Día/Noche, movimiento, reducido y salvaguardas (Deshacer y confirmación, no sustitutos). Los mínimos accesibles no se tocan.
3. **Galería P-134.** Fila con variante exacta «HTML final v1.18», elegida por Ignacio el 21 dic 2026; evidencia: fuente privada sin enlace ni ruta. Se hace constar que no hay variantes por analizar y que cada cambio visible posterior conserva su revisión de diseño.
4. **Documentos de entrada.** El protocolo 08 era la fuente de proceso y las citas concretas de v1.17 eran la verdad visual anterior; README y descartadas cambian la frase de «única referencia» a v1.18 con v1.17 como base, para no contradecir D-064.
5. **Spec.** Se reutiliza `product-experience` con requisitos añadidos (canon web y movimiento/reducido), en SHALL con escenarios WHEN/THEN de un solo WHEN cada uno.

## Riesgos y compensaciones

- [Contradicción con filas históricas de la galería] → Las filas anteriores se conservan como historia; la fila P-134 y D-064 fijan el estado actual.
- [Duplicar canon en 08] → Solo se registran los recados resumidos de #596; el detalle vive en el HTML privado.
- [Perder mínimos accesibles] → Se mantienen íntegros y se reitera su prioridad en movimiento reducido y estados.
- [Fuente privada filtrada] → La fila de galería nombra la fuente privada sin enlaces ni rutas.

## Migración y rollback

No hay migración de datos. Rollback: revertir los archivos de documentación y el change; no hay efectos en producto ni en GitHub.

# Propuesta: portar-personas-cuenta-entrada-taller-v118

## Por qué
[#654](https://github.com/IgnacioBarEsp/maca-cotizador/issues/654) es la fase 6 (F22–F24) del port web v1.18 de [#596](https://github.com/IgnacioBarEsp/maca-cotizador/issues/596). El HTML final v1.18 (P-134 en `docs/residencia/ux/11-galeria.md`) manda en apariencia y comportamiento web. Hoy `main` tiene las vistas v1.17 de Personas, Mi cuenta, Entrada, PIN y Ayuda; falta alinearlas al canon sin romper sesión, permisos, trabajo local ni recuperación.

## Qué cambia
- **Personas del taller (F22):** tablero de administración con grupos y contador de solicitudes reales, detalle de cada persona y permisos editables; aprobar, rechazar, guardar permisos, quitar y devolver acceso mediante las operaciones reales del servidor. Una colaboradora ve la explicación y vuelve a Mi cuenta; nunca se muestran acciones sobre la propia cuenta ni sobre una administradora activa. Quitar conserva «Sin acceso» 90 días y la última administradora sigue protegida por el servidor.
- **Mi cuenta (F22):** gafete del taller para quien tiene sesión y pase de invitada para quien no la tiene; nombre, rol, correo, bio y foto vigentes; Mis permisos para colaboradoras; Editar perfil, Cambiar contraseña, Cambiar de cuenta, Cerrar sesión y Borrar mi cuenta con sus confirmaciones. Carga con estados de espera, sin conexión y reintento; un borrador válido se guarda y un fallo conserva lo escrito. Al volver regresa a la pantalla de origen —cabecera, Más, Ajustes, Personas o Ayuda— con el foco en el control que la abrió.
- **Entrada (F23):** Bienvenida con «Iniciar sesión» principal, «Crear cuenta» debajo y «Seguir sin cuenta» al pie solo si la política lo permite, con la nota breve y la descarga Android existente al pie; sin APK nueva. Acceso, alta con solicitud pendiente, recuperación de contraseña e invitada son caminos separados con nombre propio; ninguno regala acceso. Se conservan los avisos de cuenta bloqueada, revocada o que requiere actualización y la decisión sobre trabajo hecho sin cuenta.
- **PIN local (F23):** superficie de desbloqueo con teclado sin cajas, intentos, espera persistente y «Olvidé mi PIN»; forma parte de la entrada y no crea una segunda configuración. #651 conserva el marco móvil, las preferencias y la configuración/activación del PIN; #654 consume su contrato, su almacén y su lógica, sin duplicar pantallas ni estado.
- **Ayuda (F24):** diez temas en renglones que abren su hoja, con respuesta breve y «Leer la respuesta completa» para conservar el texto v1.17; «Volver a ver» con recorridos que regresan a Ayuda; diagnóstico «Revisar que todo guarde bien» con resultado claro y detalle técnico solo cuando falla; pruebas sin cuenta solo para invitada autorizada. Volver conserva el origen y el foco.

## Superficies
`documentation`, `ui`, `auth-security` y `backend-api`. No se cambia el contrato del servidor ni el esquema: Personas y perfil usan los endpoints existentes; `backend-api` se declara porque el comportamiento depende de sus respuestas y errores reales. No hay migración ni cambio de sincronización.

## Dependencias y coordinación
- #643 (base web v1.18), cerrada.
- #651 (marco móvil, preferencias y PIN), abierta: se coordina el contrato de marco, el estado/almacén del PIN y los puntos de entrada; #654 no duplica Preferencias, el interruptor de PIN ni el servicio de bloqueo.
- Se respetan las fronteras de #645, #647, #648 y #649 sobre vistas de Pedidos/Catálogo/archivo cuando una pantalla de este change las enlace.

## No objetivos
APK nueva, cambiar el motor de sincronización o de datos, crear endpoints o proveedores, cuentas reales, compras, precios del negocio, publicación de material privado, variantes nuevas de diseño distintas de P-134 o cambios al aviso de privacidad fuera de su fila existente.

## Gates manuales
La publicación en GitHub del port ya cuenta con la autorización registrada en #596; este change no la ejecuta. No hay costos, licencias ni consentimientos nuevos. Cualquier publicación de evidencia usará solo datos ficticios y referencias saneadas.

## Riesgos
- **Pérdida o cruce de trabajo local al entrar o cambiar de cuenta:** se preservan las guardas de `useSession`/`accountLink` y se prueba con dos cuentas ficticias, trabajo apartado, conflictos y volver a la cuenta anterior.
- **Permisos aparentes sin respaldo:** el servidor sigue siendo la autoridad; pruebas negativas para colaboradora, cuenta propia y última administradora.
- **PIN duplicado con #651:** una sola fuente de estado y almacén; se acuerda el límite antes de programar.
- **Ayuda o cuenta incompletas al 200 % o teclado:** capturas y recorridos en Edge a 360, 390 y 1280 con Día/Noche y texto al 200 %.
- **Fuga de privados:** el HTML final y los recortes privados no se copian a Git ni a la evidencia.

## Rollback
Revertir los commits de la rama y las adaptaciones visuales de las cinco superficies. No hay migración ni cambio de servidor: las cuentas, permisos, sesiones, PIN, datos locales y avisos permanecen en sus formatos actuales. Verificar acceso, cierre, retorno y restauración con dos cuentas ficticias.

## Evidencia esperada
Automática: OpenSpec local 1.6.0 en modo estricto, pruebas de dominio/componentes/contratos afectados y pruebas negativas de autorización, sesión y PIN. Manual: Edge a 360, 390 y 1280, Día/Noche y 200 %, comparación con P-134, lector de pantalla/teclado, revisión adversarial de código y diseño, y ensayo de rollback. Todo con datos ficticios.

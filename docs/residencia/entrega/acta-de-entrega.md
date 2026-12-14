# Acta de entrega del sistema de cotizaciones y pedidos de MACA D'tallitos

**Borrador para firma** · Issue [#72](https://github.com/IgnacioBarEsp/maca-cotizador/issues/72) · Preparado el 14 de diciembre de 2026. Todo campo entre corchetes lo completa y firma Ignacio con MACA. Este borrador no sustituye la carta de terminación (Formato 8), que se emite en hoja membretada de MACA.

## 1. Datos generales

- **Proyecto:** Análisis, diseño e implementación de un sistema web para la gestión de cotizaciones y pedidos en MACA D'tallitos. [VERIFICAR con el asesor interno si el título registrado se conserva con el alcance multiplataforma; ver la [auditoría de alcance](<../guia/05 AUDITORIA DE ALCANCE Y TITULACION.md>)].
- **Empresa:** MACA D'tallitos Florales.
- **Residente:** [NOMBRE], número de control [NÚMERO DE CONTROL].
- **Periodo oficial de la residencia:** 14 de julio al 18 de diciembre de 2026, 500 horas requeridas; el conteo real está en el [registro de horas](../05-backlog-and-hours.md) y su cierre sigue [PENDIENTE].
- **Lugar y fecha de entrega:** [LUGAR], [FECHA].
- **Recibe por MACA:** la persona titular de la empresa, [NOMBRE].

## 2. Qué se entrega

| Entregable | Dónde está | Estado |
|---|---|---|
| Aplicación para Android (APK, versión 0.5.0, con su SHA-256) | Release `v0.5.0` del repositorio (pre-release «Vista previa»); [activación de despliegue y releases](../../engineering/ACTIVAR_DESPLIEGUE_Y_RELEASES.md) | Entregado como versión preliminar firmada para QA. [PENDIENTE: APK final compilado contra el backend y Firebase de MACA] |
| Aplicación web y API (Cloudflare Worker, D1, KV, respaldo diario) | Código en [`product/`](../../../product/); [ADR-001](../08-architecture-decision.md) | Operativo en el entorno de pruebas. [PENDIENTE: despliegue en las cuentas de MACA] |
| Landing pública | [`landing/`](../../../landing/README.md) | Cerrada (#195). [PENDIENTE: publicación en las cuentas y el dominio de MACA; pase final y permiso escrito, #142] |
| Código fuente | Repositorio privado `maca-cotizador` | [PENDIENTE: decisión de #65, transferir el repositorio a MACA o que Ignacio conserve su operación] |
| Manual de usuario | [Borrador del manual](../manual/borrador-manual-usuario.md) y ayuda dentro de la app (Ajustes) | Borrador v2. [PENDIENTE: puntos marcados [VERIFICAR] resueltos con MACA] |
| Manual técnico | [Manual técnico](../manual/manual-tecnico.md) | Borrador de traspaso (#69) |
| Guía 06, respaldo y restauración | [06 RESPALDO Y RESTAURACION](<../guia/06 RESPALDO Y RESTAURACION.md>) | Vigente; ensayo en [E-038](../evidence/E-038-encrypted-backup-and-restore-drill.md) |
| Guía 08, traspaso a cuentas de MACA | [08 TRASPASO A CUENTAS DE MACA](<../guia/08 TRASPASO A CUENTAS DE MACA.md>) | Vigente; sin ejecutar en las cuentas de MACA |
| Guía 09, capacitación | [09 CAPACITACION](<../guia/09 CAPACITACION.md>) | Guion listo. [PENDIENTE: sesión realizada] |
| Guía 10, guion de pruebas en el Galaxy S21 | [10 GUION S21](<../guia/10 GUION S21.md>) | Listo. [PENDIENTE: recorrido ejecutado y registrado] |
| Reporte final (tesis, Anexo XXVIII) | [Tesis de residencia](../tesis/README.md) | Redactado al corte del 11 de diciembre con marcas «[pendiente: …]» (ver [checklist](checklist-anexo-xxviii.md)) |

## 3. Cuentas y accesos

La titularidad de cada servicio y el procedimiento de traspaso están en la [guía 08](<../guia/08 TRASPASO A CUENTAS DE MACA.md>) y los roles en la [guía 06](<../guia/06 RESPALDO Y RESTAURACION.md#accesos-para-la-entrega-revisión-de-roles>). Esta acta no contiene credenciales; se guardan en el gestor de MACA.

| Servicio | Titular al firmar | Fecha del corte |
|---|---|---|
| Cloudflare (Worker, D1, KV, Pages) | [NOMBRE / ROL] | [FECHA] |
| Firebase Auth | [NOMBRE / ROL] | [FECHA] |
| Dominio | [NOMBRE / ROL] | [FECHA] |
| GitHub y Releases del APK | [NOMBRE / ROL] | [FECHA] |
| Llave privada del respaldo cifrado | [NOMBRE / ROL] | [FECHA] |

## 4. Estado del sistema al corte

- Verificado con datos ficticios en pruebas automáticas y recorridos de navegador: catálogo y cálculo, cotización, pedidos, pagos, agenda, respaldo cifrado y restauración (Tabla E.1 de los [anexos de la tesis](../tesis/anexos.md)).
- Preliminar: ninguna versión publicada es una versión final de producción; los Releases son «Vista previa».
- No se manejan datos reales de clientas en el repositorio ni en esta acta.

## 5. Qué queda pendiente y por qué

| Pendiente | Motivo | Quién |
|---|---|---|
| Despliegue en las cuentas de MACA y APK final | Requiere que MACA tenga sus cuentas, la verificación en dos pasos y la ventana de corte de la guía 08 | Ignacio y MACA |
| Capacitación a las floristas | Depende de la fecha que acuerde MACA y del manual validado | Ignacio y MACA |
| Prueba de usabilidad con tareas reales (objetivo 3) | No se ha realizado: está pendiente (el cronometraje de la línea base se canceló por D-052) | [DECIDIR si se agenda] |
| Cotización por presupuesto y ramo especial | Marcados como «Muy pronto» en la app | Fuera de esta entrega |
| Avisos de las demás reglas de compra y agenda de la semana | No implementados al corte | Fuera de esta entrega |
| Medición del tiempo de cotización (objetivo 8) | Cronometraje cancelado (D-052); no hubo tanda con el sistema | Declarado como no cumplido en la tesis |
| Dos recorridos manuales en los equipos de prueba (Tabla 5.2 de la tesis) | Pendientes del recorrido de la guía 10 | Ignacio |
| Propiedad intelectual del sistema | El convenio no contiene cláusula; la tesis no define titularidad | [VERIFICAR con el ITESZ y MACA] |
| Licencia de uso del código | Sin licencia publicada | [DECIDIR con MACA] |

## 6. Soporte y garantía

[DECIDIR con MACA: soporte posterior a la residencia, canal de contacto y alcance. No se declara aquí ningún compromiso.]

## 7. Conformidad y firmas

Las partes declaran que los entregables de la sección 2 se entregan y reciben en el estado descrito en las secciones 4 y 5.

| | Entrega | Recibe |
|---|---|---|
| Nombre | [NOMBRE], residente | [NOMBRE], titular de MACA |
| Cargo | Residente | [CARGO] |
| Fecha | [FECHA] | [FECHA] |
| Firma | [FIRMA] | [FIRMA] |

| | Asesor interno (opcional) |
|---|---|
| Nombre | [NOMBRE] |
| Fecha | [FECHA] |
| Firma | [FIRMA] |

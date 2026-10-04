# TL;DR — ADR de la arquitectura universal de producción

## Intención

Decidir y versionar la arquitectura de producción de MACA (#88) para que puedan empezar el modelo de datos y los módulos.

## Enfoque

- **ADR:** `08-architecture-decision.md`, con un costo base de USD 0:
  - Expo SDK 57;
  - SQLCipher en móvil e IndexedDB cifrado con una llave derivada de una frase de acceso en web;
  - un Cloudflare Worker con D1 y KV;
  - Firebase solo para vincular dispositivos;
  - un protocolo de sincronización propio v1;
  - respaldos lógicos en KV, cifrados con la llave pública de MACA.

  Cada componente declara su costo, su límite, su licencia, su salida y su rollback.
- **Escalamiento:** un documento, `09-scaling-path.md`, que dice qué pagar, cuándo y cuánto.
- **Evidencia:** micro-spikes aislados con datos ficticios, cada uno con tiempo acotado y un fallback decidido de antemano:
  - backend y simulador de convergencia en CI;
  - web sin conexión;
  - build de Android.
- **Registro:** decisiones D-032 en adelante, la evidencia E-009 y la revisión de las guías.

## Resultado esperado

Un ADR aprobado por Ignacio con evidencia, un simulador que se reutilizará en producción y un camino claro para escalar.

## Límite

- No incluye código de producto, cuentas de MACA, datos reales ni compras.
- Los perfiles de evidencia se declaran, pero se activan después, en una migración explícita.
- El iPhone nativo queda como gate posterior a la cuenta Apple.

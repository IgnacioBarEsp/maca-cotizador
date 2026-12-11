## Context
La landing estática de #195 es dueña de sus archivos; Pages sirve el paquete. La evidencia del orquestador corresponde al despliegue fb70689d del 9 de diciembre a las 23:38 en https://maca-floreria.pages.dev. No demuestra el cierre del change.

## Goals / Non-Goals
Comprobar publicación, recuperación, accesibilidad y rendimiento. No rediseñar ni modificar la app, comprar servicios o autorizar cuentas.

## Decisions
1. Pages sirve el paquete estático. Frente a otro hospedaje, conserva el despliegue existente y evita una migración; la capacidad real de Range sigue sin demostrarse y puede requerir otra solución. Costos, límites y licencias deben revisarse antes de cualquier contratación o cambio de plan. El mantenimiento corresponde al responsable de la landing; no se presume capacidad ilimitada.
2. El paquete debe incluir los recursos móviles no versionados autorizados. Se prueba en celular, con teclado, lector, movimiento reducido y conectividad limitada; se compara con la landing aprobada. Los errores y ausencias se registran.
3. Search Console se verificará mediante archivo y el dominio se conectará siguiendo la guía de `landing/README.md`; identidad, consentimiento y DNS son pasos del titular.

## Risks / Trade-offs
El servidor devolvió 200 completo a Range para audio y GLB: puede impedir reanudar audio y elevar transferencia. No se acepta como PASS; investigar y comprobar 206 y Content-Range con contenido correcto. Lighthouse, auditoría y ensayo de rollback están pendientes. Un despliegue sin activos móviles rompe másica y 3D.

## Migration Plan
Conservar referencia al despliegue anterior; verificar paquete y preview antes de promover. Ante regresión, restaurar el despliegue anterior de Pages y verificar URL y recursos; revertir el PR si corresponde. El ensayo y su evidencia siguen pendientes.

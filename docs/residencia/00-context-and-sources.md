# Contexto y fuentes

## Propósito

MACA D'tallitos necesita reducir el trabajo repetitivo al cotizar arreglos florales y seguir cada pedido hasta su entrega y registro de pago. El sistema reunirá modelos, recetas, materiales y precios para que cotizar sea elegir, ajustar y compartir, no volver a capturar todo desde cero.

El título oficial de la residencia se conserva tal como fue aprobado: **“Análisis, diseño e implementación de un sistema web para la gestión de cotizaciones y pedidos en MACA D'tallitos”**. La experiencia objetivo deberá funcionar de forma universal; la decisión técnica que haga eso posible aún pertenece a discovery.

## Precedencia cuando algo se contradice

| Orden | Fuente | Uso permitido |
|---:|---|---|
| 1 | Código, pruebas y especificaciones OpenSpec activas | Estado y comportamiento realmente implementado. |
| 2 | Decisiones actuales de Ignacio registradas en este directorio e issue #79 | Alcance y acuerdos actuales de producto. |
| 3 | Deck final entregado a MACA | Explicación de producto presentada a la florería. |
| 4 | Paquete de información entregado por MACA | Material de entrada para normalizar; no se copia al repositorio. |
| 5 | Documentos previos de residencia | Historia y requisitos administrativos. |
| 6 | GitHub Project #2 e issues | Estado diario, trabajo y evidencia enlazada. |

Si una fuente histórica dice algo distinto a las decisiones actuales, se conserva como historia y se registra la normalización; no se cambia en silencio.

## Fuentes revisadas

| Fuente | Hecho confirmado | Uso en el proyecto | Protección |
|---|---|---|---|
| Deck final de MACA, 15 diapositivas | Explica el recorrido, módulos, tres formas de cotizar, pedidos y la posibilidad pública condicionada. | Base de las promesas de producto. | Se conserva externamente; aquí solo se resume. |
| Fichas técnicas | Contiene 22 tablas de recetas. | Inventario de recetas a organizar y cargar. | No se copian nombres, cantidades ni fotografías. |
| `COTIZADOR.xlsx` | Tres hojas y fórmulas de cálculo existentes. | Punto de partida para discovery del motor de cotización. | No se publican costos, fórmulas completas ni celdas. |
| `Listado de flores.xlsx` | Una hoja de catálogo sin fórmulas. | Insumo para el catálogo interno. | No se replica el listado ni los precios. |
| Comentarios y audio | Aclaran conceptos operativos y dudas del material recibido. | Se consultan solo al documentar decisiones verificadas. | No se transcriben ni se suben datos personales. |
| Documentos de residencia previos | Periodo, título, 500 horas y antecedentes. | Evidencia administrativa e historia. | Se conserva el contexto, no datos personales sensibles. |
| GitHub Project #2 / issues | Backlog histórico y estado de trabajo. | Seguimiento operativo tras su depuración. | Sin datos sensibles en los issues. |

## Hechos de producto ya conocidos

- Las personas usuarias principales son Mayra y Stephanie. Tendrán cuentas separadas, pero las mismas capacidades.
- La información del cliente se guarda dentro de cada cotización o pedido; este alcance no crea un módulo independiente de clientes.
- El sistema no es punto de venta, no procesa cobros y no sustituye la administración financiera de la florería. Sí registra anticipos, pagos, forma de pago y saldo de los pedidos.
- El producto debe seguir funcionando cuando no haya conexión y sincronizar lo pendiente al reconectarse. El mecanismo y resolución de conflictos se decidirán en el ADR posterior al discovery.
- La dirección deseada es una experiencia universal, compatible con Android, iPhone y web. Esto no aprueba todavía Expo, React Native, base de datos, autenticación ni proveedor.

## Información pendiente que no se debe inventar

1. La regla de cálculo definitiva y las diferencias entre las fórmulas históricas del Excel.
2. Las reglas de redondeo, descuentos y excepciones que MACA confirme durante discovery.
3. La estrategia técnica de identidad, almacenamiento local, sincronización, respaldo y conflictos de cambios simultáneos.
4. Los builds exactos de runtime que se deberán registrar en futuras pruebas físicas, además de los dispositivos y sistemas ya validados en E-006.
5. El alcance exacto de los resúmenes de materiales y reportes de temporada.

## Regla para los archivos originales

Se consultan desde su ubicación privada y se resume únicamente lo necesario para una decisión o evidencia. Si en el futuro hiciera falta un dato real en pruebas, se usan datos ficticios, anonimizados o explícitamente autorizados. Nunca se agregan al repositorio archivos originales de MACA, teléfonos, costos, imágenes privadas, recetas completas ni audio.

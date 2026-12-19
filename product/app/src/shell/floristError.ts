import { DeliveryRefusedError } from '../../../shared/src/protocol/delivery-sync';

const actionable = /^(?:anota|añade|abre|acepta|agrega|confirma|cierra|correo o contraseña|demasiados|elige|escribe|esa clave|esa contraseña|esa cuenta|ese correo|esta cuenta|esta cotización|esta venta|este pago|este pedido|el pedido|el pago|el saldo|el cliente|el ramo|hay una versión|la contraseña|no hay conexión|no pude|no se pudo|no encontré|para seguir|pedidos está|revisa|tengo|tienes|todavía|tu clave|usa|vuelve|ya |se )/i;
const technical = /outbox|duplicate operation|expo_public_|indexeddb|sqlite|\bd1\b|\bjson\b|\bapi\b|\b[a-f0-9]{8}-[a-f0-9-]{20,}\b/i;

export function floristError(error: unknown, fallback = 'No pude guardar este cambio. Vuelve a intentarlo.'): string {
  if (!(error instanceof Error)) return fallback;
  const message = error.message.trim();
  if (error instanceof DeliveryRefusedError) return message.length <= 240 ? message : fallback;
  return message.length <= 240 && actionable.test(message) && !technical.test(message) ? message : fallback;
}

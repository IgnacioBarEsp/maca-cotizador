// #597 · Un borrador nuevo que la florista no tocó: una sola opción sin ramo, flores, descripción, foto, precio, nombre,
// presupuesto, encargo ni clienta. Solo así se sale sin preguntar cuando no se pudo guardar; cualquier otro pregunta.
// El canal no cuenta: llega elegido por defecto y cambiarlo es un toque, no algo escrito.
import type { Workspace117 } from './workspace117';

export function untouched117(state: Workspace117): boolean {
  const binding = state.binding;
  if (!binding) return true;
  const pair = binding.pair;
  return pair.parts.length === 1
    && pair.budget === null
    && binding.typed.size === 0
    && (state.names?.size ?? 0) === 0
    && (state.job ?? '').trim() === ''
    && (state.clientId ?? null) === null
    && pair.parts.every((part) => part.model === null
      && part.recipe.rows.length === 0
      && part.description.trim() === ''
      && part.photoKey === null
      && part.intent.kind === 'auto'
      && !part.intent.reason);
}

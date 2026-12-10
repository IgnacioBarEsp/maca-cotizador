// The length of a house drawing, measured from its path, so a stroke that draws itself ends exactly when the drawing is
// complete (#208, D9). Only the absolute commands the house drawings use: M, L, H, V, C, S, Q and Z.
type Point = { x: number; y: number };

const STEPS = 64;

function distance(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

function curveLength(at: (t: number) => Point): number {
  let total = 0;
  let previous = at(0);
  for (let step = 1; step <= STEPS; step += 1) {
    const next = at(step / STEPS);
    total += distance(previous, next);
    previous = next;
  }
  return total;
}

function cubic(p0: Point, p1: Point, p2: Point, p3: Point): number {
  return curveLength((t) => {
    const u = 1 - t;
    return {
      x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
      y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
    };
  });
}

function quadratic(p0: Point, p1: Point, p2: Point): number {
  return curveLength((t) => {
    const u = 1 - t;
    return { x: u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x, y: u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y };
  });
}

/** Total length of an SVG path in its own units; throws on a command the house drawings do not use. */
export function pathLength(d: string): number {
  const tokens = d.match(/[A-Za-z]|-?\d*\.?\d+(?:e-?\d+)?/g) ?? [];
  let index = 0;
  const number = () => {
    const value = Number(tokens[index++]);
    if (!Number.isFinite(value)) throw new Error(`Trazo inválido: ${d}`);
    return value;
  };
  const point = () => ({ x: number(), y: number() });
  let current: Point = { x: 0, y: 0 };
  let start: Point = current;
  let lastControl: Point | null = null;
  let command = '';
  let total = 0;
  while (index < tokens.length) {
    if (/[A-Za-z]/.test(tokens[index] ?? '')) command = tokens[index++] ?? '';
    switch (command) {
      case 'M': current = point(); start = current; lastControl = null; command = 'L'; break;
      case 'L': { const next = point(); total += distance(current, next); current = next; lastControl = null; break; }
      case 'H': { const next = { x: number(), y: current.y }; total += distance(current, next); current = next; lastControl = null; break; }
      case 'V': { const next = { x: current.x, y: number() }; total += distance(current, next); current = next; lastControl = null; break; }
      case 'C': {
        const c1 = point(); const c2 = point(); const end = point();
        total += cubic(current, c1, c2, end); current = end; lastControl = c2; break;
      }
      case 'S': {
        const c1 = lastControl ? { x: 2 * current.x - lastControl.x, y: 2 * current.y - lastControl.y } : current;
        const c2 = point(); const end = point();
        total += cubic(current, c1, c2, end); current = end; lastControl = c2; break;
      }
      case 'Q': { const c = point(); const end = point(); total += quadratic(current, c, end); current = end; lastControl = null; break; }
      case 'Z': total += distance(current, start); current = start; lastControl = null; command = ''; break;
      default: throw new Error(`Trazo con un comando que la casa no usa: ${command || tokens[index]}`);
    }
  }
  return total;
}

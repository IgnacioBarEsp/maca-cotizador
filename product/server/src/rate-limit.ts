/**
 * Rate limit key of a client address. A home or phone line gets a whole IPv6 /64, so the full address would let one
 * caller change key on every request: IPv6 counts by its first four groups. IPv4 counts as it is.
 */
export function ipKey(address: string | null): string {
  if (!address) return 'ip:desconocida';
  if (!address.includes(':')) return `ip:${address}`;
  const [head = '', tail] = address.toLowerCase().split('%')[0]!.split('::');
  const left = head ? head.split(':') : [];
  const right = tail ? tail.split(':') : [];
  const groups = tail === undefined ? left : [...left, ...Array<string>(Math.max(0, 8 - left.length - right.length)).fill('0'), ...right];
  return `ip:${groups.slice(0, 4).map((group) => group.replace(/^0+(?=.)/, '')).join(':')}::/64`;
}

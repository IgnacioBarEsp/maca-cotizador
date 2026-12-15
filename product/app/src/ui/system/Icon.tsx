// Una sola familia de íconos (E12): Lucide, 24 px, trazo 1.75. Siempre decorativos: el control que los lleva tiene nombre.
import type { LucideIcon } from 'lucide-react-native';
import { iconTokens } from './tokens';
import { useSystem } from './SystemProvider';

export function SystemIcon({ icon: Glyph, color, size = iconTokens.size }: { icon: LucideIcon; color?: string; size?: number }) {
  const { c } = useSystem();
  return <Glyph size={size} color={color ?? c.ink} strokeWidth={iconTokens.stroke} aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants" />;
}

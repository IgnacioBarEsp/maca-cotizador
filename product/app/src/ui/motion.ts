import type { DevicePreferences } from '../platform/preferences-store';
import { motion } from './theme';

export function prefersReducedMotion(system: boolean, motion: DevicePreferences['motion']): boolean {
  return system || motion === 'reducido';
}

export function canAnimatePress({ reduced, wide, instant, disabled, tab }: {
  reduced: boolean;
  wide?: boolean;
  instant?: boolean;
  disabled?: boolean;
  tab: boolean;
}): boolean {
  return !reduced && !wide && !instant && !disabled && !tab;
}

export function noticeEntrance(reduced: boolean) {
  return { target: 1, duration: reduced ? motion.noticeReducedEnter : motion.noticeEnter };
}

export function noticeAppearance(opacity: number, reduced: boolean) {
  'worklet';
  return reduced ? { opacity } : { opacity, transform: [{ translateY: motion.noticeRise * (1 - opacity) }] };
}


export function noticeExit(current: number, reduced: boolean) {
  'worklet';
  return { initialValues: noticeAppearance(current, reduced), target: 0, duration: motion.noticeExit };
}

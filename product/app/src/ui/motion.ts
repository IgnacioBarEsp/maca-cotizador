import { motion } from './theme';

export function canAnimatePress({ reduced, wide, instant, disabled, tab }: {
  reduced: boolean;
  wide?: boolean;
  instant?: boolean;
  disabled?: boolean;
  tab: boolean;
}): boolean {
  return !reduced && !wide && !instant && !disabled && !tab;
}

export function noticeDuration(reduced: boolean): number {
  return reduced ? motion.noticeReducedEnter : motion.noticeEnter;
}

export function noticeAppearance(opacity: number, reduced: boolean) {
  'worklet';
  return reduced ? { opacity } : { opacity, transform: [{ translateY: motion.noticeRise * (1 - opacity) }] };
}

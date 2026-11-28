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

export function noticeEntrance(reduced: boolean) {
  if (reduced) {
    return {
      animationName: { from: { opacity: 0 }, to: { opacity: 1 } },
      animationDuration: motion.noticeReducedEnter,
    } as const;
  }
  return {
    animationName: {
      from: { opacity: 0, transform: [{ translateY: motion.noticeRise }] },
      to: { opacity: 1, transform: [{ translateY: 0 }] },
    },
    animationDuration: motion.noticeEnter,
  } as const;
}

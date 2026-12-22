import { useLayoutEffect, useState, type ReactElement } from 'react';
import { kitReducedMotion } from '../platform/kitWeb';
import { KIT_EASE, KIT_TIMES } from './kit118Tokens';

const slideLife = `
@keyframes q118-in{from{opacity:0}}
@keyframes q118-out{to{opacity:0}}
@keyframes q118-up{from{transform:translateY(100%)}}
@keyframes q118-down{to{transform:translateY(100%)}}
@keyframes q118-pop{from{opacity:0;transform:translate(-50%,-50%) scale(.96)}}
@keyframes q118-popout{to{opacity:0;transform:translate(-50%,-50%) scale(.96)}}
@keyframes q118-menu{from{opacity:0;transform:scale(.95)}}
@keyframes q118-menuout{to{opacity:0;transform:scale(.95)}}
@keyframes q118-tk{
  from{opacity:.6;transform:translateY(14px);clip-path:inset(-10px -24px 100% -24px)}
  to{clip-path:inset(-10px -24px -32px -24px)}
}
@keyframes q118-tkout{to{opacity:0;transform:translateY(-8px) rotate(-1.2deg)}}
.q118-motion{display:contents;--q118-ease:${KIT_EASE.out}}
.q118-motion [data-q118-motion="veil"]{animation:q118-in ${KIT_TIMES.capa}ms var(--q118-ease) backwards}
.q118-motion [data-q118-motion="sheet"]{animation:q118-up ${KIT_TIMES.capa}ms var(--q118-ease) backwards}
.q118-motion [data-q118-motion="menu"]{transform-origin:top right;animation:q118-menu ${KIT_TIMES.ui}ms var(--q118-ease) backwards}
.q118-motion [data-q118-motion="ticket"]{animation:q118-tk ${KIT_TIMES.capa}ms var(--q118-ease) backwards}
.q118-motion[data-out] [data-q118-motion="veil"]{animation:q118-out ${KIT_TIMES.ui}ms var(--q118-ease) forwards}
.q118-motion[data-out] [data-q118-motion="sheet"]{animation:q118-down ${KIT_TIMES.ui}ms var(--q118-ease) forwards}
.q118-motion[data-out] [data-q118-motion="menu"]{animation:q118-menuout ${KIT_TIMES.tap}ms var(--q118-ease) forwards}
.q118-motion[data-out] [data-q118-motion="ticket"]{animation:q118-tkout ${KIT_TIMES.ui}ms var(--q118-ease) forwards}
@media(min-width:1024px){
  .q118-motion [data-q118-motion="sheet"]{animation:q118-pop ${KIT_TIMES.ui}ms var(--q118-ease) backwards}
  .q118-motion[data-out] [data-q118-motion="sheet"]{animation:q118-popout ${KIT_TIMES.tap}ms var(--q118-ease) forwards}
}
.q118-motion[data-reduced] [data-q118-motion]{animation:q118-in ${KIT_TIMES.tap}ms var(--q118-ease) backwards!important}
.q118-motion[data-reduced][data-out] [data-q118-motion]{animation:q118-out ${KIT_TIMES.tap}ms var(--q118-ease) forwards!important}
.q118-motion[data-reduced][data-out] [data-q118-motion="sheet"]{animation:none!important;visibility:hidden}
@media(prefers-reduced-motion:reduce){
  .q118-motion [data-q118-motion]{animation:q118-in ${KIT_TIMES.tap}ms var(--q118-ease) backwards!important}
  .q118-motion[data-out] [data-q118-motion]{animation:q118-out ${KIT_TIMES.tap}ms var(--q118-ease) forwards!important}
  .q118-motion[data-out] [data-q118-motion="sheet"]{animation:none!important;visibility:hidden}
}
`;

type Props = {
  children: ReactElement | null;
  allowExit: boolean;
  kind: 'sheet' | 'menu' | 'ticket';
};

/** Mantiene el último dibujo inerte durante la salida. La acción ya ocurrió. */
export function QuoteMotion118({ children, allowExit, kind }: Props) {
  const [previous, setPrevious] = useState(children);
  const reduced = kitReducedMotion();
  const duration = reduced || kind === 'menu' ? KIT_TIMES.tap : KIT_TIMES.ui;
  useLayoutEffect(() => {
    if (children !== null || !allowExit) {
      setPrevious(children);
      return;
    }
    if (previous === null) return;
    const timer = setTimeout(() => setPrevious(null), duration);
    return () => clearTimeout(timer);
  }, [allowExit, children, duration, previous]);

  const painted = children ?? (allowExit ? previous : null);
  if (painted === null) return null;
  const leaving = children === null;
  return (
    <div className="q118-motion" data-out={leaving || undefined} data-reduced={reduced || undefined} inert={leaving || undefined}>
      <style>{slideLife}</style>
      {painted}
    </div>
  );
}

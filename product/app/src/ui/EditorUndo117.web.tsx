import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';

const style = `
.q118-ticket{
  position:fixed;z-index:45;left:0;right:0;bottom:max(var(--ticket-bottom,6.0625rem),calc(env(safe-area-inset-bottom,0px) + .75rem));margin:auto;
  width:max-content;max-width:calc(100% - 2.5rem);padding:.45rem .5rem .45rem .9rem;
  display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:.75rem;
  --ticket:#fffdf9;--ticket-ink:#2e4a63;--ticket-detail:#4f5964;--ticket-line:#c6b9a4;
  background:var(--ticket);color:var(--ticket-ink);font-family:var(--m118-sans);
  box-shadow:0 10px 22px -12px rgb(40 27 20 / .5),0 0 0 1px var(--ticket-line);
}
.q118-ticket[data-night]{--ticket:#24303a;--ticket-ink:#f2e6d2;--ticket-detail:#cdc6b8;--ticket-line:#90a2aa}
.q118-ticket::before{content:"";position:absolute;inset:-5px 0 auto;height:6px;background:radial-gradient(circle at 6px 6px,var(--ticket) 4px,transparent 4.6px) 0 0/12px 6px repeat-x}
.q118-ticket time{align-self:start;padding-top:.55rem;font-size:.75em;font-weight:600;color:var(--ticket-detail);font-variant-numeric:tabular-nums}
.q118-ticket span{padding:.5rem 0;overflow-wrap:anywhere}
.q118-ticket button{align-self:stretch;min-height:48px;padding:0 .6rem;border:0;border-left:1px dashed var(--ticket-line);background:none;color:inherit;font:inherit;font-weight:600;cursor:pointer}
.q118-ticket button:focus-visible{outline:2px solid currentColor;outline-offset:2px}
.q118-ticket button:active{background:color-mix(in srgb,var(--ticket-line) 45%,transparent)}
`;

export function EditorUndo117({ night, label, onUndo, onExpire, textScale = 1 }: {
  night: boolean; label: string; onUndo: () => void; onExpire: () => void; textScale?: number;
}) {
  const [focused, setFocused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [at] = useState(() => new Date());
  const [barHeight, setBarHeight] = useState(0);
  const ticket = useRef<HTMLDivElement>(null);
  const done = useRef(false);
  const expire = useRef(onExpire);
  expire.current = onExpire;

  useLayoutEffect(() => {
    const footer = ticket.current?.closest('.m118-frame')?.querySelector<HTMLElement>('[data-testid="editor-footer"]');
    if (!footer) return;
    const update = () => setBarHeight(footer.offsetHeight);
    update();
    if (typeof ResizeObserver !== 'function') return;
    const observer = new ResizeObserver(update);
    observer.observe(footer);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (focused || hovered || done.current) return;
    const timer = setTimeout(() => {
      if (done.current) return;
      done.current = true;
      expire.current();
    }, 7000);
    return () => clearTimeout(timer);
  }, [focused, hovered]);

  return (
    <div
      ref={ticket}
      className="q118-ticket"
      data-night={night || undefined}
      data-q118-motion="ticket"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        fontSize: `${textScale * 16}px`,
        ...(barHeight > 0 ? { '--ticket-bottom': `calc(${barHeight}px + .75rem)` } : {}),
      } as CSSProperties}
    >
      <style>{style}</style>
      <time aria-hidden="true" dateTime={at.toISOString()}>{at.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', hour12: false })}</time>
      <span role="status">{label}</span>
      <button type="button" data-testid="editor-undo"
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onClick={() => {
          if (done.current) return;
          done.current = true;
          onUndo();
        }}
      >
        Deshacer
      </button>
    </div>
  );
}

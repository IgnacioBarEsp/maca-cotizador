import { useCallback, useEffect, useRef } from 'react';
import { kitHaptic } from '../platform/kitWeb';
import type { WorkshopTab117, WorkshopTarget117 } from './workshopNav117';

type WorkshopDock117Props = {
  current: WorkshopTab117;
  onOpen: (target: WorkshopTarget117) => void;
  night: boolean;
  reducedMotion: boolean;
  scale: number;
  width: number;
};

const TABS: readonly { id: WorkshopTab117; label: string }[] = [
  { id: 'home', label: 'Cotizar' },
  { id: 'agenda', label: 'Agenda' },
  { id: 'clients', label: 'Clientes' },
  { id: 'more', label: 'Más' },
];

function DockIcon({ id }: { id: WorkshopTab117 }) {
  const common = {
    className: 'm118-di',
    'aria-hidden': true,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.6,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };
  if (id === 'home') {
    return (
      <svg {...common}>
        <path d="M5 4h10l4 4v12H5V4Zm4 8h6M9 16h4M15 4v4h4" />
      </svg>
    );
  }
  if (id === 'agenda') {
    return (
      <svg {...common}>
        <rect x="4" y="5" width="16" height="15" rx="1.5" />
        <path d="M4 10h16M9 3v4M15 3v4" />
      </svg>
    );
  }
  if (id === 'clients') {
    return (
      <svg {...common}>
        <circle cx="9" cy="8" r="3.5" />
        <path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.8c2 .7 3.2 2.4 3.5 5.2" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <g fill="currentColor" stroke="none">
        <circle cx="5" cy="12" r="1.3" fill="currentColor" />
        <circle cx="12" cy="12" r="1.3" fill="currentColor" />
        <circle cx="19" cy="12" r="1.3" fill="currentColor" />
      </g>
    </svg>
  );
}

type DragState = {
  pointerId: number;
  x0: number;
  y0: number;
  active: boolean;
  near: WorkshopTab117 | null;
  target: HTMLElement | null;
};

export function WorkshopDock117({
  current,
  onOpen,
  night,
  reducedMotion,
  scale,
  width,
}: WorkshopDock117Props) {
  const navRef = useRef<HTMLElement | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const suppressClickRef = useRef(false);
  const reducedRef = useRef(reducedMotion);
  reducedRef.current = reducedMotion;

  const tabsOf = (): HTMLElement[] => Array.from(navRef.current?.querySelectorAll<HTMLElement>('.m118-dtab') ?? []);
  const centerOf = (tab: HTMLElement, nav: HTMLElement): number => {
    const r = tab.getBoundingClientRect();
    const rd = nav.getBoundingClientRect();
    return r.left + r.width / 2 - rd.left;
  };
  const nearest = (nav: HTMLElement, x: number): HTMLElement | null => {
    let best: HTMLElement | null = null;
    let bestDist = Infinity;
    for (const tab of tabsOf()) {
      const r = tab.getBoundingClientRect();
      const d = Math.abs(r.left + r.width / 2 - x);
      if (d < bestDist) { bestDist = d; best = tab; }
    }
    return best;
  };
  const ensureRaya = (nav: HTMLElement): HTMLElement => {
    let r = nav.querySelector<HTMLElement>('.m118-dk-raya');
    if (!r) {
      r = document.createElement('span');
      r.className = 'm118-dk-raya';
      r.setAttribute('aria-hidden', 'true');
      nav.appendChild(r);
    }
    return r;
  };
  const ensureSel = (nav: HTMLElement): HTMLElement => {
    let m = nav.querySelector<HTMLElement>('.m118-dk-sel');
    if (!m) {
      m = document.createElement('span');
      m.className = 'm118-dk-sel';
      m.setAttribute('aria-hidden', 'true');
      nav.insertBefore(m, nav.firstChild);
    }
    return m;
  };

  const place = useCallback((nav: HTMLElement, x: number) => {
    const r = nav.querySelector<HTMLElement>('.m118-dk-raya');
    const m = nav.querySelector<HTMLElement>('.m118-dk-sel');
    const v = `translateX(${x.toFixed(1)}px)`;
    if (r) r.style.transform = v;
    if (m) m.style.transform = v;
  }, []);

  const finish = useCallback((cancel: boolean) => {
    const g = dragRef.current;
    dragRef.current = null;
    const nav = navRef.current;
    if (!g || !nav) return;
    try { nav.releasePointerCapture(g.pointerId); } catch { /* noop */ }
    if (!g.active) return;
    suppressClickRef.current = true;
    window.setTimeout(() => { suppressClickRef.current = false; }, 400);
    if (g.target) g.target.classList.remove('m118-dk-cerca');
    const target = g.target as HTMLButtonElement | null;
    const done = () => {
      nav.classList.remove('m118-dk-va');
      const r = nav.querySelector<HTMLElement>('.m118-dk-raya');
      const m = nav.querySelector<HTMLElement>('.m118-dk-sel');
      if (r) r.style.transition = '';
      if (m) m.style.transition = '';
      const id = target?.getAttribute('data-workshop-tab') as WorkshopTab117 | null;
      if (!cancel && target && id && !(id === 'home' && current === 'home')) {
        suppressClickRef.current = false;
        onOpen(id);
      }
    };
    if (!target || cancel || reducedRef.current) { done(); return; }
    const r = nav.querySelector<HTMLElement>('.m118-dk-raya');
    const m = nav.querySelector<HTMLElement>('.m118-dk-sel');
    if (r) r.style.transition = 'transform 160ms cubic-bezier(.23,1,.32,1), opacity 160ms ease';
    if (m) m.style.transition = 'transform 160ms cubic-bezier(.23,1,.32,1), opacity 160ms ease';
    place(nav, centerOf(target, nav));
    window.setTimeout(done, 150);
  }, [current, onOpen, place]);

  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const onDown = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target?.closest('.m118-dock')) return;
      if (!event.isPrimary || event.button > 0) return;
      dragRef.current = { pointerId: event.pointerId, x0: event.clientX, y0: event.clientY, active: false, near: null, target: null };
    };
    const onMove = (event: PointerEvent) => {
      const g = dragRef.current;
      if (!g || event.pointerId !== g.pointerId) return;
      const dx = event.clientX - g.x0;
      const dy = event.clientY - g.y0;
      if (!g.active) {
        if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) return;
        g.active = true;
        ensureRaya(nav);
        try { nav.setPointerCapture(g.pointerId); } catch { /* noop */ }
        const cur = nav.querySelector<HTMLElement>('.m118-dtab[aria-current]') ?? nearest(nav, g.x0);
        const first = nav.querySelector<HTMLElement>('.m118-dtab');
        const sel = ensureSel(nav);
        if (cur || first) {
          const b = (cur || first) as HTMLElement;
          Object.assign(sel.style, { width: `${b.offsetWidth}px`, height: `${b.offsetHeight}px`, top: `${b.offsetTop}px`, marginLeft: `${-b.offsetWidth / 2}px` });
        }
        const ray = nav.querySelector<HTMLElement>('.m118-dk-raya');
        const selEl = nav.querySelector<HTMLElement>('.m118-dk-sel');
        if (ray) ray.style.transition = 'none';
        if (selEl) selEl.style.transition = 'none';
        place(nav, cur ? centerOf(cur, nav) : 0);
        void nav.offsetWidth;
        nav.classList.add('m118-dk-va');
        const tr = reducedRef.current ? 'none' : 'transform 90ms linear';
        if (ray) ray.style.transition = tr;
        if (selEl) selEl.style.transition = tr;
      }
      event.preventDefault();
      const rd = nav.getBoundingClientRect();
      const lx = Math.max(rd.left + 12, Math.min(rd.right - 12, event.clientX));
      place(nav, lx - rd.left);
      const b = nearest(nav, lx);
      if (b !== g.target) {
        if (g.target) g.target.classList.remove('m118-dk-cerca');
        g.target = b;
        if (b) { b.classList.add('m118-dk-cerca'); kitHaptic('sel'); }
      }
    };
    const onUp = (event: PointerEvent) => { if (dragRef.current && event.pointerId === dragRef.current.pointerId) finish(false); };
    const onCancel = (event: PointerEvent) => { if (dragRef.current && event.pointerId === dragRef.current.pointerId) finish(true); };
    document.addEventListener('pointerdown', onDown, true);
    document.addEventListener('pointermove', onMove, { capture: true, passive: false });
    document.addEventListener('pointerup', onUp, true);
    document.addEventListener('pointercancel', onCancel, true);
    return () => {
      document.removeEventListener('pointerdown', onDown, true);
      document.removeEventListener('pointermove', onMove, true);
      document.removeEventListener('pointerup', onUp, true);
      document.removeEventListener('pointercancel', onCancel, true);
    };
  }, [finish, place]);

  return (
    <nav
      ref={navRef}
      className="m118-dock"
      data-testid="workshop-dock"
      data-night={night ? 'true' : undefined}
      data-scale={scale}
      data-width={width}
      aria-label="Taller"
      onClickCapture={(event) => {
        if (suppressClickRef.current && (event.target as HTMLElement | null)?.closest('.m118-dock')) {
          suppressClickRef.current = false;
          event.preventDefault();
          event.stopPropagation();
        }
      }}
    >
      {TABS.map((tab) => {
        const active = tab.id === current;
        return (
          <button
            key={tab.id}
            type="button"
            className="m118-dtab"
            data-testid={`tab-${tab.id}`}
            data-workshop-tab={tab.id}
            aria-current={active ? 'page' : undefined}
            onClick={() => { if (!(tab.id === 'home' && current === 'home')) onOpen(tab.id); }}
          >
            <DockIcon id={tab.id} />
            <span>{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
}

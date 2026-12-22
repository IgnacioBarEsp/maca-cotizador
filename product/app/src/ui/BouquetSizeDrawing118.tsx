// El ramo dibujado crece con el tamaño (P-134 F14): papel, flores y moño.
export function BouquetSizeDrawing118({
  index,
  total,
  hidden = false,
}: {
  index: number;
  total: number;
  hidden?: boolean;
}) {
  const scale = total < 2 ? 0.86 : 0.62 + (0.38 * index) / Math.max(1, total - 1);
  const flowers = Math.min(7, 3 + index * 2);
  const positions: readonly (readonly [number, number])[] = [
    [32, 24], [25, 27], [39, 27], [28, 19], [36, 19], [21, 21], [43, 21],
  ];
  const classNames = [
    'k18-rd',
    hidden ? 'k18-rd-off' : '',
  ].filter(Boolean).join(' ');
  return (
    <svg className={classNames} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <g transform={`translate(32 61) scale(${scale.toFixed(3)}) translate(-32 -61)`}>
        <path className="k18-tallo" d="M30 40l-1 18M34 40l1 18M32 40v19" />
        {positions.slice(0, flowers).map(([x, y], k) => (
          <g key={k}>
            <circle className={`k18-fl k18-fl${k % 3}`} cx={x} cy={y} r="5.2" />
            <circle className="k18-fc" cx={x} cy={y} r="1.6" />
          </g>
        ))}
        <path className="k18-pap" d="M14 26l18 34 18-34c-6 4-12 5.5-18 5.5S20 30 14 26Z" />
        <path className="k18-lazo" d="M27 47c3 2 7 2 10 0M32 47l-3 6M32 47l3 6" />
      </g>
    </svg>
  );
}

export function EyeGlyph118({ open }: { open: boolean }) {
  return open ? (
    <svg className="k18-ojo" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ) : (
    <svg className="k18-ojo" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M3 3l18 18M10.6 5.6A10 10 0 0 1 12 5.5C18 5.5 21.5 12 21.5 12a17 17 0 0 1-3.3 4.1M6.1 6.9C3.8 8.6 2.5 12 2.5 12S6 18.5 12 18.5c1.6 0 3-.4 4.2-1" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
    </svg>
  );
}

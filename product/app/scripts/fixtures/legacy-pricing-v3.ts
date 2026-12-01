// Synthetic v3 pair in the shape emitted before E switched percent-only seed labels to real ratios.
export const LEGACY_PRICING_V3 = {
  pricingMode: 'percentage',
  factors: JSON.stringify([
    { id: 'f100', label: '100 %', multiplier: '2.6', isBase: true, percent: '100', isPromo: false },
    { id: 'f80', label: '80 %', multiplier: '1.8', isBase: false, percent: '80', isPromo: true },
    { id: 'f75', label: '75 %', multiplier: '1.75', isBase: false, percent: '75', isPromo: false },
    { id: 'manual-percent', label: 'Al 85 %', multiplier: '1.6', isBase: false, percent: '85', isPromo: false },
    { id: 'manual-free', label: 'Clienta ficticia frecuente', multiplier: '1.7', isBase: false, percent: '65', isPromo: false },
  ]),
} as const;

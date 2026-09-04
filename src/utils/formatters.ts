import { Currency, DamageSeverity, AnalysisReport, DamageItem } from '../types';

export const CURRENCY_CONFIG: Record<Currency, { symbol: string; labelKa: string }> = {
  USD: { symbol: '$', labelKa: 'დოლარი (USD)' },
  GEL: { symbol: '₾', labelKa: 'ლარი (GEL)' },
  EUR: { symbol: '€', labelKa: 'ევრო (EUR)' },
};

// Also export CURRENCY_RATES for header compatibility
export const CURRENCY_RATES: Record<Currency, { symbol: string; rateFromGel: number; labelKa: string }> = {
  USD: { symbol: '$', rateFromGel: 1 / 2.75, labelKa: 'დოლარი (USD)' },
  GEL: { symbol: '₾', rateFromGel: 1, labelKa: 'ლარი (GEL)' },
  EUR: { symbol: '€', rateFromGel: 1 / 3.00, labelKa: 'ევრო (EUR)' },
};

export function formatPrice(amount: number, currency: Currency = 'USD'): string {
  const cfg = CURRENCY_CONFIG[currency] || CURRENCY_CONFIG.USD;
  const rounded = Math.round(amount);
  return `${rounded.toLocaleString()} ${cfg.symbol}`;
}

// Backward compatibility helper
export function formatCurrency(amount: number, currency: Currency = 'USD'): string {
  return formatPrice(amount, currency);
}

export function getSeverityBadge(severity: DamageSeverity): {
  labelKa: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
} {
  switch (severity) {
    case 'minor':
      return {
        labelKa: 'მსუბუქი დაზიანება',
        bgClass: 'bg-emerald-500/10',
        textClass: 'text-emerald-700',
        borderClass: 'border-emerald-500/20',
      };
    case 'moderate':
      return {
        labelKa: 'საშუალო დაზიანება',
        bgClass: 'bg-amber-500/10',
        textClass: 'text-amber-700',
        borderClass: 'border-amber-500/20',
      };
    case 'severe':
      return {
        labelKa: 'მძიმე დაზიანება',
        bgClass: 'bg-orange-500/10',
        textClass: 'text-orange-700',
        borderClass: 'border-orange-500/20',
      };
    case 'critical':
      return {
        labelKa: 'კრიტიკული / გეომეტრია',
        bgClass: 'bg-rose-500/10',
        textClass: 'text-rose-700',
        borderClass: 'border-rose-500/20',
      };
    default:
      return {
        labelKa: 'განუსაზღვრელი',
        bgClass: 'bg-slate-500/10',
        textClass: 'text-slate-700',
        borderClass: 'border-slate-500/20',
      };
  }
}

export function calculateDetailedTotals(report: AnalysisReport) {
  let sumOriginalParts = 0;
  let sumPatentParts = 0;
  let sumSelectedParts = 0;

  let sumStraighten = 0;
  let sumPaint = 0;
  let sumInstall = 0;

  report.damageItems.forEach((item) => {
    const orig = Number(item.costOriginal ?? item.costNewOem ?? 0);
    const patent = Number(item.costPatent ?? item.costAftermarket ?? 0);
    const straighten = Number(item.straightenCost ?? 0);
    const paint = Number(item.paintCost ?? 0);
    const install = Number(item.installCost ?? 0);

    sumOriginalParts += orig;
    sumPatentParts += patent;

    if (item.selectedOption === 'patent') {
      sumSelectedParts += patent;
    } else {
      sumSelectedParts += orig;
    }

    sumStraighten += straighten;
    sumPaint += paint;
    sumInstall += install;
  });

  const totalLaborCalculated = sumStraighten + sumPaint + sumInstall;
  const totalLabor = report.laborBreakdown?.totalLabor || totalLaborCalculated;

  return {
    totalOriginal: sumOriginalParts + totalLabor,
    sumOriginalParts,
    totalPatent: sumPatentParts + totalLabor,
    sumPatentParts,
    customTotal: sumSelectedParts + totalLabor,
    sumSelectedParts,
    sumStraighten,
    sumPaint,
    sumInstall,
    totalLabor,
  };
}

export function calculateTotals(report: AnalysisReport) {
  const detailed = calculateDetailedTotals(report);
  return {
    budgetTotal: detailed.totalPatent,
    budgetParts: detailed.sumPatentParts,
    usedTotal: Math.round(detailed.sumOriginalParts * 0.7) + detailed.totalLabor,
    usedParts: Math.round(detailed.sumOriginalParts * 0.7),
    newOemTotal: detailed.totalOriginal,
    newOemParts: detailed.sumOriginalParts,
    customTotal: detailed.customTotal,
    customParts: detailed.sumSelectedParts,
    totalLabor: detailed.totalLabor,
  };
}

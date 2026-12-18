export interface StatsItem {
  published: boolean;
  /** Asset code of the payment currency, e.g. "USDC" or "XLM". */
  asset: string;
  /** Amount in the asset's own units, represented as a decimal string. */
  amount: string;
}

export interface PlatformStats {
  publishedCount: number;
  volumeByAsset: Record<string, string>;
}

interface Decimal {
  units: bigint;
  scale: number;
}

function parseDecimal(value: string): Decimal {
  if (!/^-?\d+(\.\d+)?$/.test(value)) {
    throw new Error(`Invalid payment amount: ${value}`);
  }

  const [whole, fraction = ''] = value.split('.');
  const units = BigInt(`${whole}${fraction}`);
  return { units, scale: fraction.length };
}

function addDecimals(left: Decimal, right: Decimal): Decimal {
  const scale = Math.max(left.scale, right.scale);
  return {
    units:
      left.units * 10n ** BigInt(scale - left.scale) +
      right.units * 10n ** BigInt(scale - right.scale),
    scale,
  };
}

function formatDecimal({ units, scale }: Decimal): string {
  const negative = units < 0n;
  const digits = (negative ? -units : units)
    .toString()
    .padStart(scale + 1, '0');
  if (scale === 0) return `${negative ? '-' : ''}${digits}`;

  const whole = digits.slice(0, -scale);
  const fraction = digits.slice(-scale).replace(/0+$/, '');
  return `${negative ? '-' : ''}${whole}${fraction ? `.${fraction}` : ''}`;
}

/**
 * Drafts are excluded from the count and volume, and volume is reported per
 * asset: USDC and XLM are different units and must never be summed together.
 */
export function computePlatformStats(items: StatsItem[]): PlatformStats {
  const totals = new Map<string, Decimal>();
  let publishedCount = 0;

  for (const item of items) {
    if (!item.published) continue;
    publishedCount += 1;
    const amount = parseDecimal(item.amount);
    const total = totals.get(item.asset);
    totals.set(item.asset, total ? addDecimals(total, amount) : amount);
  }

  const volumeByAsset = Object.fromEntries(
    [...totals].map(([asset, total]) => [asset, formatDecimal(total)]),
  );
  return { publishedCount, volumeByAsset };
}

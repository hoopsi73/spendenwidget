const eurFormatter = new Intl.NumberFormat("de-AT", {
  style: "currency",
  currency: "EUR",
});

export function formatEuro(value: number): string {
  return eurFormatter.format(value);
}

export function formatEuroCompact(value: number): string {
  return `${new Intl.NumberFormat("de-AT", {
    maximumFractionDigits: 0,
  }).format(value)} €`;
}

export function roundEuro(value: number): number {
  return Math.round(value * 100) / 100;
}

export function hasAtMostTwoDecimals(value: number): boolean {
  const cents = value * 100;
  return Math.abs(cents - Math.round(cents)) < 1e-6;
}

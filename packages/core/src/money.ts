// Money is integer pesewas (GHS × 100) everywhere; these are the only edge conversions.

const grouping = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

/** 125000 → "GH₵ 1,250.00". Throws on non-integer or unsafe input. */
export function formatGHS(pesewas: number): string {
  if (!Number.isSafeInteger(pesewas)) throw new RangeError(`Not integer pesewas: ${pesewas}`);
  const abs = Math.abs(pesewas);
  const cedis = grouping.format(Math.trunc(abs / 100));
  const rest = String(abs % 100).padStart(2, '0');
  return `${pesewas < 0 ? '-' : ''}GH₵ ${cedis}.${rest}`;
}

const CEDIS = /^(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,2}))?$/;

/** Staff-entered cedi string ("1,250.00", "12.5") → integer pesewas. Non-negative only. */
export function toPesewas(cedis: string): number {
  const match = CEDIS.exec(cedis.trim());
  const [, wholePart, fractionPart = ''] = match ?? [];
  if (!match || wholePart === undefined)
    throw new RangeError(`Not a cedi amount: ${JSON.stringify(cedis)}`);
  const whole = Number(wholePart.replaceAll(',', ''));
  const fraction = Number(fractionPart.padEnd(2, '0'));
  const pesewas = whole * 100 + fraction;
  if (!Number.isSafeInteger(pesewas)) throw new RangeError(`Amount too large: ${cedis}`);
  return pesewas;
}

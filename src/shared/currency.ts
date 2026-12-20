const ONES = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
];

const TENS = [
  '',
  '',
  'Twenty',
  'Thirty',
  'Forty',
  'Fifty',
  'Sixty',
  'Seventy',
  'Eighty',
  'Ninety',
];

function convertBelowThousand(n: number): string {
  const num = Math.floor(n);
  if (num === 0) return '';
  if (num < 20) return ONES[num];
  if (num < 100) {
    const ten = Math.floor(num / 10);
    const rem = num % 10;
    return rem === 0 ? TENS[ten] : `${TENS[ten]} ${ONES[rem]}`;
  }
  const hundred = Math.floor(num / 100);
  const rem = num % 100;
  if (rem === 0) return `${ONES[hundred]} Hundred`;
  return `${ONES[hundred]} Hundred and ${convertBelowThousand(rem)}`;
}

/**
 * Converts an INR amount to Indian currency words.
 * Example: 348 -> "Rupees Three Hundred and Forty Eight Only."
 */
export function convertInrToWords(amount: number): string {
  if (!Number.isFinite(amount) || amount < 0) {
    return 'Rupees Zero Only.';
  }

  const rounded = Math.round(amount * 100) / 100;
  let rupees = Math.floor(rounded);
  const paise = Math.round((rounded - rupees) * 100);

  if (rupees === 0 && paise === 0) {
    return 'Rupees Zero Only.';
  }

  const parts: string[] = [];

  if (rupees >= 10000000) {
    const crores = Math.floor(rupees / 10000000);
    parts.push(`${convertBelowThousand(crores)} Crore`);
    rupees %= 10000000;
  }

  if (rupees >= 100000) {
    const lakhs = Math.floor(rupees / 100000);
    parts.push(`${convertBelowThousand(lakhs)} Lakh`);
    rupees %= 100000;
  }

  if (rupees >= 1000) {
    const thousands = Math.floor(rupees / 1000);
    parts.push(`${convertBelowThousand(thousands)} Thousand`);
    rupees %= 1000;
  }

  if (rupees > 0) {
    if (parts.length > 0 && rupees < 100) {
      parts.push(`and ${convertBelowThousand(rupees)}`);
    } else {
      parts.push(convertBelowThousand(rupees));
    }
  }

  let result = `Rupees ${parts.join(' ')}`;
  if (paise > 0) {
    result += ` and ${convertBelowThousand(paise)} Paise`;
  }
  return `${result} Only.`;
}

export function formatInr(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(safe);
}

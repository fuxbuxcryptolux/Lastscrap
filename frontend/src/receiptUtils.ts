import { ReceiptConfig, ReceiptItem, TaxLine } from './types';

let counter = 0;
export function uid(prefix = 'k'): string {
  counter += 1;
  return `${prefix}_${Date.now().toString(36)}_${counter}_${Math.floor(
    Math.random() * 1e6,
  ).toString(36)}`;
}

export function mkItem(
  name = '',
  code = '',
  flag = '',
  price = '',
  taxCode = '',
): ReceiptItem {
  return { key: uid('item'), name, code, flag, price, taxCode };
}

export function mkTax(label = 'TAX 1', rate = '', amount = ''): TaxLine {
  return { key: uid('tax'), label, rate, amount };
}

export function computeTotals(c: ReceiptConfig) {
  const subtotal = c.items.reduce(
    (s, i) => s + (parseFloat(i.price) || 0),
    0,
  );
  const taxes = c.taxes.map((t) => ({
    ...t,
    amount: (subtotal * (parseFloat(t.rate) || 0)) / 100,
  }));
  const taxSum = taxes.reduce((s, t) => s + t.amount, 0);
  const total = subtotal + taxSum;
  return { subtotal, taxes, total };
}

export interface DisplayTotals {
  subtotal: string;
  taxes: { label: string; rate: string; amount: string }[];
  total: string;
}

export function resolveDisplay(c: ReceiptConfig): DisplayTotals {
  if (c.autoTotals) {
    const t = computeTotals(c);
    return {
      subtotal: t.subtotal.toFixed(2),
      taxes: c.taxes.map((tx, i) => ({
        label: tx.label,
        rate: tx.rate,
        amount: t.taxes[i].amount.toFixed(2),
      })),
      total: t.total.toFixed(2),
    };
  }
  return {
    subtotal: c.subtotal,
    taxes: c.taxes.map((tx) => ({
      label: tx.label,
      rate: tx.rate,
      amount: tx.amount,
    })),
    total: c.total,
  };
}

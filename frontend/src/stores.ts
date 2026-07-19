import { ReceiptConfig } from './types';
import { mkItem, mkTax, uid } from './receiptUtils';

export interface StoreLocation {
  id: string;
  chain: string;
  displayName: string; // store name printed on receipt
  storeNumber: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  phone: string;
  feedbackLine: string;
  tagline: string;
}

export const CURATED_STORES: StoreLocation[] = [
  {
    id: 'wm-1290',
    chain: 'Walmart',
    displayName: 'Walmart',
    storeNumber: '1290',
    address: '1801 US HIGHWAY 421',
    city: 'WILKESBORO',
    state: 'NC',
    zip: '28697',
    phone: '336-667-7691',
    feedbackLine: 'Give us feedback @ survey.walmart.com',
    tagline: 'Low Prices You Can Trust. Every Day.',
  },
  {
    id: 'wm-01249',
    chain: 'Walmart',
    displayName: 'Walmart',
    storeNumber: '01249',
    address: '610 W 29TH ST',
    city: 'SAN ANGELO',
    state: 'TX',
    zip: '76903',
    phone: '325-655-4949',
    feedbackLine: 'Give us feedback @ survey.walmart.com',
    tagline: 'Low Prices You Can Trust. Every Day.',
  },
  {
    id: 'wm-3783',
    chain: 'Walmart',
    displayName: 'Walmart',
    storeNumber: '3783',
    address: '3838 S SEMORAN BLVD',
    city: 'ORLANDO',
    state: 'FL',
    zip: '32822',
    phone: '407-737-2453',
    feedbackLine: 'Give us feedback @ survey.walmart.com',
    tagline: 'Low Prices You Can Trust. Every Day.',
  },
  {
    id: 'tg-1375',
    chain: 'Target',
    displayName: 'TARGET',
    storeNumber: 'T-1375',
    address: '900 NICOLLET MALL',
    city: 'MINNEAPOLIS',
    state: 'MN',
    zip: '55403',
    phone: '612-338-0059',
    feedbackLine: 'Tell us: informtarget.com',
    tagline: 'Expect More. Pay Less.',
  },
  {
    id: 'tg-2601',
    chain: 'Target',
    displayName: 'TARGET',
    storeNumber: 'T-2601',
    address: '1863 NEWPORT BLVD',
    city: 'COSTA MESA',
    state: 'CA',
    zip: '92627',
    phone: '949-646-6994',
    feedbackLine: 'Tell us: informtarget.com',
    tagline: 'Expect More. Pay Less.',
  },
  {
    id: 'kr-532',
    chain: 'Kroger',
    displayName: 'KROGER',
    storeNumber: '00532',
    address: '11390 MONTGOMERY RD',
    city: 'CINCINNATI',
    state: 'OH',
    zip: '45249',
    phone: '513-489-7900',
    feedbackLine: 'Rate us: krogerfeedback.com',
    tagline: 'Fresh for Everyone.',
  },
  {
    id: 'wg-5837',
    chain: 'Walgreens',
    displayName: 'WALGREENS',
    storeNumber: '05837',
    address: '1601 CENTRAL AVE',
    city: 'CHARLOTTE',
    state: 'NC',
    zip: '28205',
    phone: '704-334-0993',
    feedbackLine: 'Survey: survey.walgreens.com',
    tagline: 'At the corner of happy & healthy.',
  },
  {
    id: 'hd-3608',
    chain: 'Home Depot',
    displayName: 'THE HOME DEPOT',
    storeNumber: '3608',
    address: '2450 CUMBERLAND PKWY SE',
    city: 'ATLANTA',
    state: 'GA',
    zip: '30339',
    phone: '770-956-2110',
    feedbackLine: 'Tell us: homedepot.com/survey',
    tagline: 'How Doers Get More Done.',
  },
  {
    id: 'cvs-4521',
    chain: 'CVS',
    displayName: 'CVS pharmacy',
    storeNumber: '04521',
    address: '215 PEACHTREE ST NE',
    city: 'ATLANTA',
    state: 'GA',
    zip: '30303',
    phone: '404-524-5959',
    feedbackLine: 'Survey: cvshealthsurvey.com',
    tagline: 'Health is everything.',
  },
  {
    id: 'cst-9004',
    chain: 'Costco',
    displayName: 'COSTCO WHOLESALE',
    storeNumber: '0342',
    address: '1600 EL CAMINO REAL',
    city: 'SOUTH SAN FRANCISCO',
    state: 'CA',
    zip: '94080',
    phone: '650-829-6600',
    feedbackLine: 'Member survey: costco.com',
    tagline: 'Wholesale prices, every day.',
  },
];

// Combined average sales-tax rate (%) by US state.
export const STATE_TAX: Record<string, number> = {
  AL: 9.24, AK: 1.76, AZ: 8.37, AR: 9.44, CA: 8.85, CO: 7.81, CT: 6.35,
  DE: 0, DC: 6.0, FL: 7.0, GA: 7.4, HI: 4.5, ID: 6.02, IL: 8.86, IN: 7.0,
  IA: 6.94, KS: 8.75, KY: 6.0, LA: 9.55, ME: 5.5, MD: 6.0, MA: 6.25, MI: 6.0,
  MN: 7.49, MS: 7.07, MO: 8.29, MT: 0, NE: 6.97, NV: 8.24, NH: 0, NJ: 6.6,
  NM: 7.62, NY: 8.53, NC: 7.0, ND: 7.04, OH: 7.24, OK: 8.99, OR: 0, PA: 6.34,
  RI: 7.0, SC: 7.5, SD: 6.4, TN: 9.55, TX: 8.25, UT: 7.25, VT: 6.36, VA: 5.77,
  WA: 9.38, WV: 6.55, WI: 5.43, WY: 5.44,
};

export const MANAGERS = [
  'KATHRINE', 'MARCUS', 'DAVID', 'ANGELA', 'ROBERT', 'TANYA', 'JAMAL',
  'PRIYA', 'STEVEN', 'MONICA', 'DEREK', 'LUCY', 'CARLOS', 'BRENDA',
];

const CARD_TYPES = ['VISA', 'MASTERCARD', 'DISCOVER', 'AMEX'];

function randDigits(n: number): string {
  let s = '';
  for (let i = 0; i < n; i += 1) s += Math.floor(Math.random() * 10);
  return s;
}
function randHex(n: number): string {
  const h = '0123456789ABCDEF';
  let s = '';
  for (let i = 0; i < n; i += 1) s += h[Math.floor(Math.random() * 16)];
  return s;
}
function randAlnum(n: number): string {
  const c = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789';
  let s = '';
  for (let i = 0; i < n; i += 1) s += c[Math.floor(Math.random() * c.length)];
  return s;
}
export function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}
export function randomManager(): string {
  return pick(MANAGERS);
}

function group(str: string, size: number): string {
  return (str.match(new RegExp(`.{1,${size}}`, 'g')) || []).join(' ');
}

export function taxRateForState(state: string): number {
  return STATE_TAX[(state || '').toUpperCase()] ?? 7.0;
}

export function fmtDate(d: Date): string {
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const yy = String(d.getFullYear()).slice(2);
  return `${mm}/${dd}/${yy}`;
}
export function fmtTime(d: Date): string {
  return d.toTimeString().slice(0, 8);
}

export interface QuickItemInput {
  name: string;
  price: string; // unit price
  quantity: string;
  upc?: string;
}

export interface QuickStoreInput {
  displayName: string;
  storeNumber: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  phone: string;
  manager: string;
  feedbackLine: string;
  tagline: string;
}

export type PaymentMethod = 'DEBIT' | 'CREDIT' | 'CASH';

export interface BuildQuickOpts {
  store: QuickStoreInput;
  items: QuickItemInput[];
  payment: PaymentMethod;
  taxRate: string;
  date: string;
  time: string;
  presetId?: string;
}

export function buildQuickReceipt(opts: BuildQuickOpts): ReceiptConfig {
  const { store, items, payment, taxRate, date, time } = opts;

  // expand each item by its quantity into individual receipt lines
  const lines = [];
  let itemCount = 0;
  let subtotal = 0;
  for (const it of items) {
    const unit = parseFloat(it.price) || 0;
    const qty = Math.max(1, parseInt(it.quantity, 10) || 1);
    const code = (it.upc && it.upc.replace(/\D/g, '')) || randDigits(12);
    for (let i = 0; i < qty; i += 1) {
      lines.push(
        mkItem(
          it.name.toUpperCase().slice(0, 24),
          code,
          '',
          unit.toFixed(2),
          'X',
        ),
      );
      subtotal += unit;
      itemCount += 1;
    }
  }

  const rate = parseFloat(taxRate) || 0;
  const taxAmount = (subtotal * rate) / 100;
  const total = subtotal + taxAmount;

  // realism codes
  const op = randDigits(6);
  const te = randDigits(2);
  const tr = randDigits(5);
  const tc = group(randDigits(20), 4);
  const barcodeValue = randDigits(16);

  // payment block
  let paymentMethod = 'EFT DEBIT';
  let payFrom = 'PAY FROM PRIMARY';
  let cardType = 'US DEBIT';
  let tenderType = 'DEBIT TEND';
  let tenderAmount = total.toFixed(2);
  let changeDue = '0.00';
  if (payment === 'CREDIT') {
    paymentMethod = 'CREDIT';
    payFrom = 'PAY FROM CARD';
    cardType = pick(CARD_TYPES);
    tenderType = 'CREDIT TEND';
  } else if (payment === 'CASH') {
    paymentMethod = 'CASH';
    payFrom = 'PAY FROM CASH';
    cardType = 'CASH';
    tenderType = 'CASH TEND';
    const tender = Math.ceil(total / 5) * 5; // round up to next $5
    tenderAmount = tender.toFixed(2);
    changeDue = (tender - total).toFixed(2);
  }

  const d = new Date();
  const footerTime = fmtTime(new Date(d.getTime() + 8000));

  return {
    presetId: opts.presetId || 'custom',
    feedbackLine: store.feedbackLine || 'Thank you for shopping with us',
    thankYouId: randAlnum(11),
    storeName: store.displayName,
    phone: store.phone,
    manager: store.manager || randomManager(),
    address: store.address,
    cityLine: `${store.city} ${store.state} ${store.zip}`.trim(),
    storeInfoLine: `ST# ${store.storeNumber} OP# ${op} TE# ${te} TR# ${tr}`,
    items: lines.length ? lines : [mkItem('ITEM', randDigits(12), '', '0.00', 'X')],
    autoTotals: true,
    subtotal: subtotal.toFixed(2),
    taxes: [mkTax('TAX 1', rate.toFixed(3), taxAmount.toFixed(2))],
    total: total.toFixed(2),
    tenderType,
    tenderAmount,
    changeDue,
    paymentMethod,
    payFrom,
    totalPurchase: total.toFixed(2),
    cardType,
    cardLast4: payment === 'CASH' ? '' : randDigits(4),
    refNumber: randDigits(12),
    networkId: randDigits(4),
    apprCode: randDigits(6),
    aid: `A${randDigits(15)}`,
    aac: randHex(16),
    terminal: `${randAlnum(2)}${randDigits(6)}`,
    date,
    time,
    itemsSold: String(itemCount),
    tcNumber: tc,
    barcodeValue,
    tagline: store.tagline || 'Thank you — come again!',
    footerDate: date,
    footerTime,
  };
}

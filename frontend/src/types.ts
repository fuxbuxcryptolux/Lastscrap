export interface ReceiptItem {
  key: string;
  name: string;
  code: string;
  flag: string; // shown after code e.g. 'F'
  price: string;
  taxCode: string; // shown after price e.g. '0','N','X'
}

export interface TaxLine {
  key: string;
  label: string; // e.g. 'TAX 1'
  rate: string; // e.g. '8.250'
  amount: string; // used when autoTotals is false
}

export interface ReceiptConfig {
  presetId: string;

  // header
  feedbackLine: string;
  thankYouId: string;
  storeName: string;

  phone: string;
  manager: string;
  address: string;
  cityLine: string;
  storeInfoLine: string;

  // items
  items: ReceiptItem[];

  // totals
  autoTotals: boolean;
  subtotal: string;
  taxes: TaxLine[];
  total: string;

  // tender
  tenderType: string;
  tenderAmount: string;
  changeDue: string;

  // payment block
  paymentMethod: string;
  payFrom: string;
  totalPurchase: string;
  cardType: string;
  cardLast4: string;
  refNumber: string;
  networkId: string;
  apprCode: string;
  aid: string;
  aac: string;
  terminal: string;

  // transaction / footer
  date: string;
  time: string;
  itemsSold: string;
  tcNumber: string;
  barcodeValue: string;
  tagline: string;
  footerDate: string;
  footerTime: string;
}

export interface Draft {
  id: string;
  name: string;
  preset_id: string;
  config: ReceiptConfig;
  thumbnail?: string | null;
  realistic: boolean;
  created_at: string;
  updated_at: string;
}

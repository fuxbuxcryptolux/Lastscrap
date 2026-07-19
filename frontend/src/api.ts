import { Draft, ReceiptConfig } from './types';

const BASE = process.env.EXPO_PUBLIC_BACKEND_URL;
const API = `${BASE}/api`;

export interface SaveDraftPayload {
  name: string;
  preset_id: string;
  config: ReceiptConfig;
  thumbnail?: string;
  realistic: boolean;
}

export async function listDrafts(): Promise<Draft[]> {
  const r = await fetch(`${API}/receipts`);
  if (!r.ok) throw new Error(`listDrafts failed: ${r.status}`);
  return r.json();
}

export async function saveDraft(payload: SaveDraftPayload): Promise<Draft> {
  const r = await fetch(`${API}/receipts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!r.ok) throw new Error(`saveDraft failed: ${r.status}`);
  return r.json();
}

export async function deleteDraft(id: string): Promise<void> {
  const r = await fetch(`${API}/receipts/${id}`, { method: 'DELETE' });
  if (!r.ok) throw new Error(`deleteDraft failed: ${r.status}`);
}

export interface LootItem {
  name: string;
  price: number;
  rarity: string;
  points: number;
}

export interface ScanResult {
  id: string;
  store_name: string;
  tc_number: string;
  date: string;
  items: LootItem[];
  loot_count: number;
  total_points: number;
  valid: boolean;
  registered?: boolean;
  bonus_points?: number;
  created_at: string;
}

export interface Inventory {
  total_points: number;
  total_items: number;
  total_scans: number;
  unique_items: number;
  rarity_counts: Record<string, number>;
  items: { name: string; count: number; rarity: string; price: number; points: number }[];
}

export async function scanReceipt(imageBase64: string): Promise<ScanResult> {
  const r = await fetch(`${API}/scan`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ image_base64: imageBase64 }),
  });
  if (!r.ok) throw new Error(`scan failed: ${r.status}`);
  return r.json();
}

export async function getInventory(): Promise<Inventory> {
  const r = await fetch(`${API}/inventory`);
  if (!r.ok) throw new Error(`inventory failed: ${r.status}`);
  return r.json();
}

export interface ExtractedItem {
  name: string;
  price: number;
  quantity: number;
  unit_price: string;
  upc: string;
}

export async function quickExtractItems(imageBase64: string): Promise<ExtractedItem[]> {
  const r = await fetch(`${API}/quick/extract`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ image_base64: imageBase64, kind: 'item' }),
  });
  if (!r.ok) throw new Error(`item extract failed: ${r.status}`);
  const data = await r.json();
  return data.items ?? [];
}

export interface ExtractedStore {
  store_name: string;
  store_number: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  phone: string;
  manager: string;
}

export async function quickExtractStore(imageBase64: string): Promise<ExtractedStore> {
  const r = await fetch(`${API}/quick/extract`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ image_base64: imageBase64, kind: 'store' }),
  });
  if (!r.ok) throw new Error(`store extract failed: ${r.status}`);
  return r.json();
}

export interface RegisterLootPayload {
  tc_number: string;
  barcode_value: string;
  store_name: string;
  items: { name: string; price: number }[];
}

export async function registerLoot(payload: RegisterLootPayload): Promise<void> {
  const r = await fetch(`${API}/registry`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!r.ok) throw new Error(`registerLoot failed: ${r.status}`);
}

// Build a registry payload from a full receipt config.
export function registryFromConfig(config: {
  tcNumber: string;
  barcodeValue: string;
  storeName: string;
  items: { name: string; price: string }[];
}): RegisterLootPayload {
  return {
    tc_number: config.tcNumber,
    barcode_value: config.barcodeValue,
    store_name: config.storeName,
    items: config.items.map((i) => ({
      name: i.name,
      price: parseFloat(i.price) || 0,
    })),
  };
}

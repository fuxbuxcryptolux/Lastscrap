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

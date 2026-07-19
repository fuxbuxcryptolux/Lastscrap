# ThermalGen — Receipt Generator (for game design)

## Original Problem Statement
Build a mobile app that uses a Walmart receipt photo as a reference template. The app has editable "boxes" for everything on the receipt (store name, items, item IDs, transaction IDs, barcode, totals, card info, date/time). The user edits every aspect and a realistic receipt photo is generated for their game.

Phase 2 (requested mid-build): a **scan & validate** game mechanic — players photograph "scavenged" receipts, an OCR/ML pipeline extracts fields (esp. the TC# / transaction code), and the app validates the code against a game "valid loot" database, rewarding the player.

## User Choices
- Output: BOTH clean + realistic (toggle).
- Templates: Walmart-style + multiple presets (Walmart / Target / Shell Gas / Diner).
- Fields: match everything on the reference receipt.
- Output action: save receipt image to phone gallery.
- Barcode: CODE128 that encodes the real typed value.

## Architecture
- **Frontend**: Expo Router (SDK 54), file-based tabs `(tabs)/index` (Create) + `(tabs)/drafts` (Drafts). Brutalist UI (0-radius, 2pt borders, red accent). Monospace receipt canvas (JetBrains Mono), Space Grotesk UI font. `@gorhom/bottom-sheet` live preview, `react-native-view-shot` capture, `expo-media-library` gallery save, `expo-barcode-generator` (CODE128), `react-native-keyboard-controller` forms.
- **Backend**: FastAPI + Motor/MongoDB. `/api/receipts` CRUD storing draft configs + base64 thumbnails (uuid ids, no `_id` leakage).
- **State**: `ReceiptContext` (config, presets, item/tax ops, realistic toggle, toast).

## User Personas
- Game designer / hobbyist creating props (fake receipts) for a scavenging game.
- Player (Phase 2) who scans receipts to validate loot and earn rewards.

## Core Requirements (static)
1. Fully editable receipt fields incl. dynamic line items and per-field payment/transaction data.
2. Live preview + clean/realistic rendering.
3. CODE128 barcode encoding the typed value.
4. Save image to gallery; save/reuse drafts.
5. (Phase 2) Scan receipt photo -> OCR extract -> validate TC# against loot DB -> reward.

## Implemented (2026-07-19)
- ✅ Full editor: store info, dynamic line items (add/remove), totals with auto-calc toggle, full payment block, transaction/barcode/footer.
- ✅ 4 presets (Walmart matches the reference photo exactly), preset chip row.
- ✅ Live-preview bottom sheet, clean/realistic (paper texture + torn edges) toggle.
- ✅ CODE128 barcode rendering the typed value.
- ✅ Save to gallery (native) with full permission-handling flow + settings redirect modal.
- ✅ Save / list / load / delete drafts (backend CRUD, verified via pytest + UI).
- ✅ Tabs navigation, toast system.

## Backlog
- **P1**: More presets; custom logo upload; export/share sheet; scan history screen with per-scan detail; sell/convert loot to currency.
- **P2**: Receipt data randomizer; multi-select delete in drafts; leaderboard; LLM timeout + image-size cap on /api/scan (non-blocking hardening).

## Implemented — Phase 2 (2026-07-19)
- ✅ Scan tab: take photo (native) or upload image; contextual camera/photo permissions + settings-redirect modal.
- ✅ Backend /api/scan: OpenAI **gpt-4o** vision OCR (Emergent LLM key) extracts store, TC#, and line items; each item = loot with rarity (by price) + points; stored in Mongo. Non-receipt images return valid=false (no 500).
- ✅ /api/inventory aggregation (total points, rarity counts, unique items) + /api/scans history + DELETE reset.
- ✅ Loot tab: total-points hero, rarity bar, collection list with rarity badges + counts; empty state.
- ✅ Verified: backend pytest 6/6, frontend full scan→loot flow (iteration_3).

## Next Tasks
1. (Optional) Link generated receipts to a "registered loot" table so a specific generated TC# can be flagged rare/special on scan.
2. P1 items above (share/export, sell loot, scan history detail).

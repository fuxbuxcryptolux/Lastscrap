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
- **P0 (Phase 2 — next)**: Scan & validate mechanic.
  - Camera capture (expo-camera) with contextual permission flow.
  - OCR/vision extraction (needs a vision model — GPT-4o / Gemini via Emergent LLM key, backend endpoint).
  - "Valid loot" DB: register generated receipts (by TC#/barcode) as valid loot; scanner matches extracted TC# -> reward + rarity.
  - Player rewards/inventory + satisfying scan animation/feedback.
- **P1**: More presets (grocery, pharmacy, fast food); custom logo upload; export share sheet.
- **P2**: Randomizer (auto-generate plausible receipt data); multi-select delete in drafts.

## Next Tasks
1. Confirm Phase 2 vision/OCR model choice with user, then run integration_expert.
2. Build camera scan screen + backend OCR + validate endpoint + loot registry.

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

## Implemented — Phase 3: Quick Make (2026-07-19)
- ✅ Quick tab: upload/photograph an ITEM (cart/product) → gpt-4o OCR auto-fills name/price/quantity; single or multiple items; manual add/edit/remove.
- ✅ Store selection: curated dropdown (10 real-looking locations incl. Walmart #1290 Wilkesboro) OR upload a STORE photo → gpt-4o auto-fills store#/address/city/state/zip/phone/manager.
- ✅ Auto-realism (all editable): rotating register IDs (OP#/TE#/TR#), date/time, REF/APPR/network/AID/AAC/terminal/card last-4, TC#, barcode value, random manager.
- ✅ State-based sales tax (STATE_TAX map) auto-applied; payment method DEBIT/CREDIT/CASH (cash computes change).
- ✅ Quick result: clean/realistic preview + Save to Gallery + Save Draft + "Edit in full editor" (loads into Create) + Make another.
- ✅ Backend /api/quick/extract (kind=item|store); verified with the user's real Walmart cart + store screenshots (Degree $8.97; #1290 Wilkesboro). Non-product images return empty, no 500.
- ✅ Verified: backend pytest 4/4, full frontend flow (iteration_4). 5 tabs: Create/Quick/Scan/Loot/Drafts.

## Implemented — Phase 4: Registered Loot loop (2026-07-19)
- ✅ /api/registry (POST upsert by normalized TC#, GET list, DELETE clear); crafted receipts auto-register their TC#.
- ✅ Auto-register on Quick Make generate and on Create editor Save (gallery/draft).
- ✅ /api/scan matches scanned TC# against registry → boosts every item to RARE+ and adds +100 bonus; result flagged `registered`.
- ✅ Scan result shows a "REGISTERED LOOT · RARITY BOOSTED" banner. Verified backend 6/6 + frontend wiring (iteration_5). Full loop: craft → register → scan → guaranteed rare.

## Backlog
- **P1**: Save custom user stores; share/export sheet; scan-history detail; sell/convert loot to currency.
- **P2**: Randomizer; multi-select delete; leaderboard/streaks; LLM timeout + image-size cap; React 19 element.ref dep warning.

## Next Tasks
1. P1 items above (custom saved stores, share/export).
2. Optional: link a generated receipt's TC# to a "registered loot" entry so crafted receipts drop as rare when scanned.

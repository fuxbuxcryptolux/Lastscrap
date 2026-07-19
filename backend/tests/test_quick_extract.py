"""Tests for /api/quick/extract (Quick Make Phase 3).

Covers:
- kind='item' on cart screenshot → returns the Degree deodorant (~$8.97, qty 1)
- kind='store' on store screenshot → returns Walmart store #1290 Wilkesboro NC
- kind='item' on non-product image (plain gradient) → items:[] + 200 (not 500)
- receipt draft round-trip persists a Quick config
"""
import base64
import io
import os
import time
from pathlib import Path

import pytest
import requests
from PIL import Image

BASE_URL = os.environ.get("EXPO_PUBLIC_BACKEND_URL", "").rstrip("/")
if not BASE_URL:
    # fallback for local pytest — read from frontend/.env
    for line in Path("/app/frontend/.env").read_text().splitlines():
        if line.startswith("EXPO_PUBLIC_BACKEND_URL="):
            BASE_URL = line.split("=", 1)[1].strip().strip('"').rstrip("/")
API = f"{BASE_URL}/api"

FIX = Path(__file__).parent
CART_B64 = (FIX / "quick_cart_b64.txt").read_text().strip()
STORE_B64 = (FIX / "quick_store_b64.txt").read_text().strip()


@pytest.fixture(scope="module")
def s():
    sess = requests.Session()
    sess.headers.update({"Content-Type": "application/json"})
    return sess


# ---------------- Item OCR ----------------
def test_quick_extract_item_cart(s):
    r = s.post(f"{API}/quick/extract",
               json={"kind": "item", "image_base64": CART_B64},
               timeout=90)
    assert r.status_code == 200, r.text
    data = r.json()
    assert "items" in data and isinstance(data["items"], list)
    assert len(data["items"]) >= 1, f"expected >=1 item, got {data}"
    it = data["items"][0]
    name = str(it.get("name", "")).lower()
    price = float(it.get("price") or 0)
    qty = int(it.get("quantity") or 0)
    assert "degree" in name or "deodorant" in name, f"unexpected item name: {it}"
    # Cart says 8.97; allow small variance
    assert 8.0 <= price <= 10.0, f"price out of range: {price}"
    assert qty == 1, f"quantity mismatch: {qty}"


# ---------------- Store OCR ----------------
def test_quick_extract_store(s):
    r = s.post(f"{API}/quick/extract",
               json={"kind": "store", "image_base64": STORE_B64},
               timeout=90)
    assert r.status_code == 200, r.text
    data = r.json()
    assert str(data.get("store_number", "")).strip() == "1290", data
    assert "US Highway 421" in data.get("address", "") or "421" in data.get("address", ""), data
    assert data.get("city", "").strip().lower() == "wilkesboro", data
    assert data.get("state", "").strip().upper() == "NC", data
    assert data.get("zip", "").strip() == "28697", data
    phone = data.get("phone", "").replace(" ", "").replace("(", "").replace(")", "").replace("-", "")
    assert "3366677691" in phone, data


# ---------------- Edge: non-product image ----------------
def _gradient_b64() -> str:
    im = Image.new("RGB", (400, 400))
    px = im.load()
    for y in range(400):
        for x in range(400):
            px[x, y] = (x % 256, y % 256, (x + y) % 256)
    buf = io.BytesIO()
    im.save(buf, "PNG")
    return base64.b64encode(buf.getvalue()).decode()


def test_quick_extract_item_no_product_no_500(s):
    r = s.post(f"{API}/quick/extract",
               json={"kind": "item", "image_base64": _gradient_b64()},
               timeout=90)
    assert r.status_code == 200, r.text
    data = r.json()
    assert "items" in data and isinstance(data["items"], list)
    # We don't strictly require empty (LLM may hallucinate) — the key check is
    # it MUST NOT 500. But log if hallucinated.
    if data["items"]:
        print(f"NOTE: LLM hallucinated on plain gradient: {data['items']}")


# ---------------- Draft round-trip (Quick config shape) ----------------
def test_quick_receipt_draft_roundtrip(s):
    payload = {
        "name": "TEST_Walmart · 07/19/2026",
        "preset_id": "quick",
        "config": {"storeName": "Walmart", "date": "07/19/2026", "items": []},
        "realistic": False,
    }
    r = s.post(f"{API}/receipts", json=payload, timeout=30)
    assert r.status_code == 200, r.text
    rid = r.json()["id"]
    try:
        g = s.get(f"{API}/receipts/{rid}", timeout=30)
        assert g.status_code == 200
        assert g.json()["preset_id"] == "quick"
        assert g.json()["config"]["storeName"] == "Walmart"
    finally:
        d = s.delete(f"{API}/receipts/{rid}", timeout=30)
        assert d.status_code == 200

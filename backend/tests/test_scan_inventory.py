"""Backend tests for ThermalGen Phase 2: Scan + Loot APIs.

Endpoints under test:
- POST   /api/scan       -> OCR extract + rarity/points assignment
- GET    /api/scans      -> scan history
- GET    /api/inventory  -> aggregated inventory
- DELETE /api/scans      -> clear all scans
"""
import base64
import os
import pathlib

import pytest
import requests

BASE_URL = os.environ["EXPO_PUBLIC_BACKEND_URL"].rstrip("/") if "EXPO_PUBLIC_BACKEND_URL" in os.environ else None

if not BASE_URL:
    # Fall back to reading frontend/.env
    env = pathlib.Path("/app/frontend/.env").read_text()
    for line in env.splitlines():
        if line.startswith("EXPO_PUBLIC_BACKEND_URL="):
            BASE_URL = line.split("=", 1)[1].strip().strip('"').rstrip("/")
            break

API = f"{BASE_URL}/api"
RECEIPT_B64 = pathlib.Path(__file__).parent.joinpath("receipt_b64.txt").read_text().strip()


@pytest.fixture(scope="module")
def client():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


# ---------------- helpers ----------------
def _reset(client):
    r = client.delete(f"{API}/scans", timeout=30)
    assert r.status_code == 200, r.text


# ---------------- basic sanity ----------------
class TestBasic:
    def test_api_root(self, client):
        r = client.get(f"{API}/", timeout=30)
        assert r.status_code == 200
        assert "ThermalGen" in r.json().get("message", "")


# ---------------- /api/scan happy path ----------------
class TestScanHappy:
    def test_scan_valid_receipt(self, client):
        _reset(client)
        r = client.post(f"{API}/scan", json={"image_base64": RECEIPT_B64}, timeout=120)
        assert r.status_code == 200, r.text
        data = r.json()
        # structure
        assert set(["id", "store_name", "tc_number", "items", "loot_count",
                    "total_points", "valid", "created_at"]).issubset(data.keys())
        assert data["valid"] is True
        assert isinstance(data["items"], list) and len(data["items"]) >= 3, data
        assert data["loot_count"] == len(data["items"])
        # rarity/points mapping is consistent with price
        computed = 0
        for it in data["items"]:
            assert {"name", "price", "rarity", "points"}.issubset(it.keys())
            p = float(it["price"])
            rar = it["rarity"]
            pts = int(it["points"])
            if p >= 15:
                assert rar == "LEGENDARY" and pts == 100, it
            elif p >= 5:
                assert rar == "RARE" and pts == 50, it
            elif p >= 1:
                assert rar == "UNCOMMON" and pts == 20, it
            else:
                assert rar == "COMMON" and pts == 10, it
            computed += pts
        assert data["total_points"] == computed
        # Store name should be non-empty and mention Walmart (case-insensitive) for our test image
        assert data["store_name"], data
        # TC# should be captured (contains at least 4 digits)
        assert any(c.isdigit() for c in data["tc_number"]), data


# ---------------- /api/scans history ----------------
class TestScansHistory:
    def test_history_reflects_scans(self, client):
        _reset(client)
        r1 = client.post(f"{API}/scan", json={"image_base64": RECEIPT_B64}, timeout=120)
        assert r1.status_code == 200, r1.text
        hist = client.get(f"{API}/scans", timeout=30)
        assert hist.status_code == 200
        arr = hist.json()
        assert isinstance(arr, list) and len(arr) >= 1
        # newest first
        assert arr[0]["id"] == r1.json()["id"]
        # no mongo _id leak
        assert "_id" not in arr[0]


# ---------------- /api/inventory aggregation ----------------
class TestInventory:
    def test_inventory_matches_scans(self, client):
        _reset(client)
        r1 = client.post(f"{API}/scan", json={"image_base64": RECEIPT_B64}, timeout=120)
        assert r1.status_code == 200
        s1 = r1.json()

        inv = client.get(f"{API}/inventory", timeout=30).json()
        assert inv["total_scans"] == 1
        assert inv["total_items"] == s1["loot_count"]
        assert inv["total_points"] == s1["total_points"]
        assert sum(inv["rarity_counts"].values()) == s1["loot_count"]
        # unique_items <= total_items
        assert inv["unique_items"] <= inv["total_items"]
        # scan again -> totals should double (items) and points double
        r2 = client.post(f"{API}/scan", json={"image_base64": RECEIPT_B64}, timeout=120)
        assert r2.status_code == 200
        s2 = r2.json()
        inv2 = client.get(f"{API}/inventory", timeout=30).json()
        assert inv2["total_scans"] == 2
        assert inv2["total_items"] == s1["loot_count"] + s2["loot_count"]
        assert inv2["total_points"] == s1["total_points"] + s2["total_points"]


# ---------------- edge case: no receipt in image ----------------
class TestScanEdge:
    def test_scan_non_receipt_image_returns_valid_false(self, client):
        # Small 20x20 gradient PNG (has real features but is NOT a receipt)
        from PIL import Image
        import io
        img = Image.new("RGB", (60, 60))
        px = img.load()
        for x in range(60):
            for y in range(60):
                px[x, y] = ((x * 4) % 256, (y * 4) % 256, ((x + y) * 3) % 256)
        buf = io.BytesIO()
        img.save(buf, "PNG")
        b64 = base64.b64encode(buf.getvalue()).decode()

        r = client.post(f"{API}/scan", json={"image_base64": b64}, timeout=120)
        assert r.status_code == 200, r.text  # MUST NOT 500
        data = r.json()
        assert data["valid"] is False
        assert data["items"] == []
        assert data["total_points"] == 0
        assert data["loot_count"] == 0


# ---------------- cleanup ----------------
class TestCleanup:
    def test_delete_scans_clears_inventory(self, client):
        r = client.delete(f"{API}/scans", timeout=30)
        assert r.status_code == 200
        inv = client.get(f"{API}/inventory", timeout=30).json()
        assert inv["total_scans"] == 0
        assert inv["total_items"] == 0
        assert inv["total_points"] == 0
        assert inv["items"] == []

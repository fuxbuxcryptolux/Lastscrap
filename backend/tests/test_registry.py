"""Phase 4 - Registered Loot tests: /api/registry + registered match in /api/scan."""
import os
import base64
import subprocess
from pathlib import Path

import pytest
import requests

BASE_URL = os.environ.get("EXPO_PUBLIC_BACKEND_URL") or Path("/app/frontend/.env").read_text().split(
    "EXPO_PUBLIC_BACKEND_URL="
)[1].split("\n")[0].strip()
BASE_URL = BASE_URL.rstrip("/")
API = f"{BASE_URL}/api"

RECEIPT_B64_PATH = Path(__file__).parent / "receipt_b64.txt"
# The synthetic receipt PNG contains TC# 1234-5678-9012-3456-7890.
RECEIPT_TC = "1234-5678-9012-3456-7890"
RECEIPT_TC_NORM = "12345678901234567890"


@pytest.fixture(scope="module")
def receipt_b64() -> str:
    if not RECEIPT_B64_PATH.exists():
        subprocess.run(
            ["python", str(Path(__file__).parent / "gen_receipt.py")],
            check=True,
        )
    return RECEIPT_B64_PATH.read_text().strip()


@pytest.fixture(scope="module", autouse=True)
def clean_env():
    # Cleanup registry + scans before AND after the entire module.
    requests.delete(f"{API}/registry", timeout=15)
    requests.delete(f"{API}/scans", timeout=15)
    yield
    requests.delete(f"{API}/registry", timeout=15)
    requests.delete(f"{API}/scans", timeout=15)


# --------- /api/registry CRUD -----------------------------------------------

class TestRegistryCRUD:
    def test_create_registry_entry(self):
        payload = {
            "tc_number": "AA11 BB22 CC33",
            "barcode_value": "9999",
            "store_name": "TEST_STORE",
            "items": [{"name": "TEST_ITEM", "price": 3.5}],
        }
        r = requests.post(f"{API}/registry", json=payload, timeout=15)
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["tc_key"] == "AA11BB22CC33"
        assert data["store_name"] == "TEST_STORE"
        assert data["items"][0]["name"] == "TEST_ITEM"

        # GET verifies persistence
        listing = requests.get(f"{API}/registry", timeout=15).json()
        keys = [e["tc_key"] for e in listing]
        assert "AA11BB22CC33" in keys

    def test_upsert_same_tc_no_duplicate(self):
        # Post same TC# with different spacing/case -> normalized to same key
        payload = {
            "tc_number": "aa11-bb22-cc33",
            "barcode_value": "",
            "store_name": "TEST_STORE_UPDATED",
            "items": [],
        }
        r = requests.post(f"{API}/registry", json=payload, timeout=15)
        assert r.status_code == 200
        listing = requests.get(f"{API}/registry", timeout=15).json()
        matches = [e for e in listing if e["tc_key"] == "AA11BB22CC33"]
        assert len(matches) == 1, "Upsert should not create duplicate"
        assert matches[0]["store_name"] == "TEST_STORE_UPDATED"

    def test_empty_tc_and_barcode_400(self):
        r = requests.post(
            f"{API}/registry",
            json={"tc_number": "", "barcode_value": "", "store_name": "x", "items": []},
            timeout=15,
        )
        assert r.status_code == 400

    def test_barcode_only_creates_entry(self):
        r = requests.post(
            f"{API}/registry",
            json={"tc_number": "", "barcode_value": "BC-123", "store_name": "", "items": []},
            timeout=15,
        )
        assert r.status_code == 200
        assert r.json()["tc_key"] == "BC123"


# --------- Registered match in /api/scan ------------------------------------

class TestScanRegisteredMatch:
    def test_registered_scan_all_rare_plus_bonus(self, receipt_b64):
        # 1. clear registry, register the receipt's TC# with spacing/case tweak
        requests.delete(f"{API}/registry", timeout=15)
        reg_payload = {
            "tc_number": "  1234 5678 9012 3456 7890  ",  # differs from image formatting
            "barcode_value": "",
            "store_name": "WALMART",
            "items": [],
        }
        rr = requests.post(f"{API}/registry", json=reg_payload, timeout=15)
        assert rr.status_code == 200
        assert rr.json()["tc_key"] == RECEIPT_TC_NORM

        # 2. scan the receipt
        r = requests.post(
            f"{API}/scan", json={"image_base64": receipt_b64}, timeout=90
        )
        assert r.status_code == 200, r.text
        data = r.json()
        # If OCR failed to read TC, skip (not a phase 4 bug)
        if not data.get("tc_number"):
            pytest.skip(f"OCR did not read TC#: got {data}")
        # Normalize what OCR read - must match our registered key
        import re
        got_key = re.sub(r"[^A-Za-z0-9]", "", data["tc_number"]).upper()
        assert got_key == RECEIPT_TC_NORM, (
            f"OCR TC mismatch. read={data['tc_number']!r} norm={got_key!r}"
        )
        assert data["registered"] is True, f"registered flag not set: {data}"
        assert data["bonus_points"] == 100
        assert len(data["items"]) > 0
        for it in data["items"]:
            assert it["rarity"] in ("RARE", "LEGENDARY"), (
                f"Item {it['name']} rarity={it['rarity']} (expected RARE/LEGENDARY)"
            )
        # total_points = sum(item points) + 100 bonus
        expected = sum(i["points"] for i in data["items"]) + 100
        assert data["total_points"] == expected

    def test_non_registered_scan(self, receipt_b64):
        # Clear registry -> same receipt should now scan with normal rarities
        requests.delete(f"{API}/registry", timeout=15)
        r = requests.post(
            f"{API}/scan", json={"image_base64": receipt_b64}, timeout=90
        )
        assert r.status_code == 200
        data = r.json()
        assert data["registered"] is False
        assert data["bonus_points"] == 0
        if not data["items"]:
            pytest.skip("OCR returned no items")
        # Not every item should be forced Rare+ (price-based).
        # Our receipt has items <$1 (TOOTHPASTE 0.99) and 1-5$ range so we
        # expect at least one COMMON or UNCOMMON.
        rarities = {i["rarity"] for i in data["items"]}
        assert rarities & {"COMMON", "UNCOMMON"}, (
            f"Expected some non-rare tiers in normal scan; got {rarities}"
        )
        # total_points equals sum with no bonus
        assert data["total_points"] == sum(i["points"] for i in data["items"])

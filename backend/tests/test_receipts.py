"""Tests for ThermalGen receipt CRUD API."""
import os
import re
import pytest
import requests

BASE = os.environ["EXPO_PUBLIC_BACKEND_URL"].rstrip("/") if os.environ.get("EXPO_PUBLIC_BACKEND_URL") else None

# Fallback to /app/frontend/.env
if not BASE:
    with open("/app/frontend/.env") as f:
        for line in f:
            if line.startswith("EXPO_PUBLIC_BACKEND_URL="):
                BASE = line.split("=", 1)[1].strip().strip('"')
                break

API = f"{BASE}/api"
UUID_RE = re.compile(r"^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$")


@pytest.fixture
def client():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture
def sample_payload():
    return {
        "name": "TEST_Walmart Draft",
        "preset_id": "walmart",
        "config": {"storeName": "TEST_STORE", "items": [], "taxes": []},
        "thumbnail": "iVBORw0KGgoAAA==",
        "realistic": False,
    }


created_ids = []


def test_root(client):
    r = client.get(f"{API}/")
    assert r.status_code == 200
    assert "message" in r.json()


def test_create_receipt(client, sample_payload):
    r = client.post(f"{API}/receipts", json=sample_payload)
    assert r.status_code == 200, r.text
    d = r.json()
    assert UUID_RE.match(d["id"])
    assert "_id" not in d
    assert d["name"] == sample_payload["name"]
    assert d["preset_id"] == "walmart"
    assert d["realistic"] is False
    assert d["config"]["storeName"] == "TEST_STORE"
    assert d["created_at"] and d["updated_at"]
    created_ids.append(d["id"])


def test_list_receipts_newest_first(client, sample_payload):
    # create two
    r1 = client.post(f"{API}/receipts", json={**sample_payload, "name": "TEST_A"})
    r2 = client.post(f"{API}/receipts", json={**sample_payload, "name": "TEST_B"})
    assert r1.status_code == 200 and r2.status_code == 200
    id1, id2 = r1.json()["id"], r2.json()["id"]
    created_ids.extend([id1, id2])

    r = client.get(f"{API}/receipts")
    assert r.status_code == 200
    lst = r.json()
    assert isinstance(lst, list)
    for item in lst:
        assert "_id" not in item
        assert UUID_RE.match(item["id"])
    ids = [x["id"] for x in lst]
    # newest first: id2 should come before id1
    assert ids.index(id2) < ids.index(id1)


def test_get_receipt(client, sample_payload):
    r = client.post(f"{API}/receipts", json=sample_payload)
    rid = r.json()["id"]
    created_ids.append(rid)

    g = client.get(f"{API}/receipts/{rid}")
    assert g.status_code == 200
    d = g.json()
    assert d["id"] == rid
    assert "_id" not in d


def test_get_receipt_404(client):
    r = client.get(f"{API}/receipts/nonexistent-id-xyz")
    assert r.status_code == 404


def test_update_receipt(client, sample_payload):
    r = client.post(f"{API}/receipts", json=sample_payload)
    rid = r.json()["id"]
    created_ids.append(rid)

    upd = client.put(f"{API}/receipts/{rid}", json={"name": "TEST_UPDATED", "realistic": True})
    assert upd.status_code == 200
    d = upd.json()
    assert d["name"] == "TEST_UPDATED"
    assert d["realistic"] is True
    assert "_id" not in d

    # Verify via GET
    g = client.get(f"{API}/receipts/{rid}").json()
    assert g["name"] == "TEST_UPDATED"
    assert g["realistic"] is True


def test_update_receipt_404(client):
    r = client.put(f"{API}/receipts/missing-id", json={"name": "x"})
    assert r.status_code == 404


def test_delete_receipt(client, sample_payload):
    r = client.post(f"{API}/receipts", json=sample_payload)
    rid = r.json()["id"]

    d = client.delete(f"{API}/receipts/{rid}")
    assert d.status_code == 200
    assert d.json().get("success") is True

    # Verify via GET => 404
    g = client.get(f"{API}/receipts/{rid}")
    assert g.status_code == 404


def test_delete_receipt_404(client):
    r = client.delete(f"{API}/receipts/nonexistent-xyz")
    assert r.status_code == 404


def teardown_module(module):
    """Cleanup any leftover test drafts."""
    for rid in created_ids:
        try:
            requests.delete(f"{API}/receipts/{rid}", timeout=5)
        except Exception:
            pass

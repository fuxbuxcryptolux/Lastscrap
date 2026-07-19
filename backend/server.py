from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Dict, Any, Optional
import uuid
import json
import re
from datetime import datetime, timezone
from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


# ---------------- Models ----------------
class ReceiptDraft(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    preset_id: str = "walmart"
    config: Dict[str, Any]
    thumbnail: Optional[str] = None  # raw base64 png
    realistic: bool = False
    created_at: str = Field(default_factory=now_iso)
    updated_at: str = Field(default_factory=now_iso)


class ReceiptDraftCreate(BaseModel):
    name: str
    preset_id: str = "walmart"
    config: Dict[str, Any]
    thumbnail: Optional[str] = None
    realistic: bool = False


class ReceiptDraftUpdate(BaseModel):
    name: Optional[str] = None
    preset_id: Optional[str] = None
    config: Optional[Dict[str, Any]] = None
    thumbnail: Optional[str] = None
    realistic: Optional[bool] = None


def _clean(doc: dict) -> dict:
    return {k: v for k, v in doc.items() if k != "_id"}


# ---------------- Routes ----------------
@api_router.get("/")
async def root():
    return {"message": "ThermalGen API"}


@api_router.post("/receipts", response_model=ReceiptDraft)
async def create_receipt(payload: ReceiptDraftCreate):
    draft = ReceiptDraft(**payload.dict())
    await db.receipts.insert_one(draft.dict())
    return draft


@api_router.get("/receipts", response_model=List[ReceiptDraft])
async def list_receipts():
    docs = await db.receipts.find().sort("updated_at", -1).to_list(1000)
    return [ReceiptDraft(**_clean(d)) for d in docs]


@api_router.get("/receipts/{receipt_id}", response_model=ReceiptDraft)
async def get_receipt(receipt_id: str):
    doc = await db.receipts.find_one({"id": receipt_id})
    if not doc:
        raise HTTPException(status_code=404, detail="Receipt not found")
    return ReceiptDraft(**_clean(doc))


@api_router.put("/receipts/{receipt_id}", response_model=ReceiptDraft)
async def update_receipt(receipt_id: str, payload: ReceiptDraftUpdate):
    doc = await db.receipts.find_one({"id": receipt_id})
    if not doc:
        raise HTTPException(status_code=404, detail="Receipt not found")
    updates = {k: v for k, v in payload.dict().items() if v is not None}
    updates["updated_at"] = now_iso()
    await db.receipts.update_one({"id": receipt_id}, {"$set": updates})
    doc = await db.receipts.find_one({"id": receipt_id})
    return ReceiptDraft(**_clean(doc))


@api_router.delete("/receipts/{receipt_id}")
async def delete_receipt(receipt_id: str):
    res = await db.receipts.delete_one({"id": receipt_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Receipt not found")
    return {"success": True}


# ---------------- Scan & Loot (Phase 2) ----------------
class ScanRequest(BaseModel):
    image_base64: str


def _rarity_for(price: float):
    if price >= 15:
        return ("LEGENDARY", 100)
    if price >= 5:
        return ("RARE", 50)
    if price >= 1:
        return ("UNCOMMON", 20)
    return ("COMMON", 10)


def _parse_json(text: str) -> dict:
    """Best-effort extraction of a JSON object from an LLM response."""
    if not text:
        return {}
    cleaned = text.strip()
    # strip markdown fences
    cleaned = re.sub(r"^```(?:json)?", "", cleaned).strip()
    cleaned = re.sub(r"```$", "", cleaned).strip()
    try:
        return json.loads(cleaned)
    except Exception:
        match = re.search(r"\{.*\}", cleaned, re.DOTALL)
        if match:
            try:
                return json.loads(match.group(0))
            except Exception:
                return {}
    return {}


async def _extract_receipt(image_base64: str) -> dict:
    api_key = os.environ.get("EMERGENT_LLM_KEY")
    if not api_key:
        raise HTTPException(status_code=500, detail="LLM key not configured")
    chat = LlmChat(
        api_key=api_key,
        session_id=str(uuid.uuid4()),
        system_message=(
            "You are an OCR engine that reads photos of retail receipts and "
            "returns STRICT JSON only, with no commentary or markdown."
        ),
    ).with_model("openai", "gpt-4o")

    prompt = (
        "Read this receipt image. Return ONLY a JSON object with keys: "
        "store_name (string), tc_number (string: the transaction code / TC# / "
        "reference number; empty string if none), date (string; empty if none), "
        "items (array of objects, each with name (string) and price (number)). "
        "Only include real purchased line items. Ignore subtotal, tax, total, "
        "change and payment/card lines. If the image is not a readable receipt, "
        "return items as an empty array. Respond with JSON only."
    )
    image = ImageContent(image_base64=image_base64)
    resp = await chat.send_message(
        UserMessage(text=prompt, file_contents=[image])
    )
    return _parse_json(resp)


@api_router.post("/scan")
async def scan_receipt(payload: ScanRequest):
    b64 = payload.image_base64 or ""
    if "," in b64 and b64.strip().startswith("data:"):
        b64 = b64.split(",", 1)[1]

    try:
        data = await _extract_receipt(b64)
    except HTTPException:
        raise
    except Exception as e:
        logger.exception("scan extraction failed")
        raise HTTPException(status_code=502, detail=f"OCR failed: {e}")

    raw_items = data.get("items") or []
    loot = []
    total_points = 0
    for it in raw_items:
        name = str(it.get("name", "")).strip()
        if not name:
            continue
        try:
            price = float(it.get("price") or 0)
        except (TypeError, ValueError):
            price = 0.0
        rarity, points = _rarity_for(price)
        total_points += points
        loot.append(
            {
                "name": name,
                "price": round(price, 2),
                "rarity": rarity,
                "points": points,
            }
        )

    result = {
        "id": str(uuid.uuid4()),
        "store_name": str(data.get("store_name", "")).strip(),
        "tc_number": str(data.get("tc_number", "")).strip(),
        "date": str(data.get("date", "")).strip(),
        "items": loot,
        "loot_count": len(loot),
        "total_points": total_points,
        "valid": len(loot) > 0,
        "registered": False,
        "bonus_points": 0,
        "created_at": now_iso(),
    }

    # Registered-loot check: if the scanned TC# matches a crafted receipt,
    # every item drops as guaranteed Rare+ with a bonus.
    scan_key = _tc_norm(result["tc_number"])
    if scan_key and loot:
        reg = await db.loot_registry.find_one({"tc_key": scan_key})
        if reg:
            rare_rank = RARITY_LADDER.index("RARE")
            regenerated = 0
            for l in loot:
                rank = (
                    RARITY_LADDER.index(l["rarity"])
                    if l["rarity"] in RARITY_LADDER
                    else 0
                )
                rank = max(rank, rare_rank)
                l["rarity"] = RARITY_LADDER[rank]
                l["points"] = RARITY_POINTS[l["rarity"]]
                regenerated += l["points"]
            result["registered"] = True
            result["bonus_points"] = 100
            result["total_points"] = regenerated + 100

    await db.scans.insert_one(dict(result))
    return result


@api_router.get("/scans")
async def list_scans():
    docs = await db.scans.find().sort("created_at", -1).to_list(500)
    return [_clean(d) for d in docs]


@api_router.get("/inventory")
async def get_inventory():
    docs = await db.scans.find().to_list(1000)
    agg: Dict[str, Any] = {}
    total_points = 0
    total_items = 0
    rarity_counts = {"COMMON": 0, "UNCOMMON": 0, "RARE": 0, "LEGENDARY": 0}
    for d in docs:
        for it in d.get("items", []):
            name = it.get("name", "")
            rarity = it.get("rarity", "COMMON")
            points = int(it.get("points", 0))
            price = float(it.get("price", 0) or 0)
            total_points += points
            total_items += 1
            if rarity in rarity_counts:
                rarity_counts[rarity] += 1
            if name not in agg:
                agg[name] = {
                    "name": name,
                    "count": 0,
                    "rarity": rarity,
                    "price": price,
                    "points": points,
                }
            agg[name]["count"] += 1
    items = sorted(agg.values(), key=lambda x: (-x["points"], x["name"]))
    return {
        "total_points": total_points,
        "total_items": total_items,
        "total_scans": len(docs),
        "unique_items": len(agg),
        "rarity_counts": rarity_counts,
        "items": items,
    }


@api_router.delete("/scans")
async def clear_scans():
    await db.scans.delete_many({})
    return {"success": True}


# ---------------- Registered Loot (Phase 4) ----------------
RARITY_LADDER = ["COMMON", "UNCOMMON", "RARE", "LEGENDARY"]
RARITY_POINTS = {"COMMON": 10, "UNCOMMON": 20, "RARE": 50, "LEGENDARY": 100}


def _tc_norm(s: str) -> str:
    return re.sub(r"[^A-Za-z0-9]", "", s or "").upper()


class RegistryCreate(BaseModel):
    tc_number: str = ""
    barcode_value: str = ""
    store_name: str = ""
    items: List[Dict[str, Any]] = []


@api_router.post("/registry")
async def register_loot(payload: RegistryCreate):
    key = _tc_norm(payload.tc_number) or _tc_norm(payload.barcode_value)
    if not key:
        raise HTTPException(status_code=400, detail="tc_number or barcode required")
    entry = {
        "id": str(uuid.uuid4()),
        "tc_key": key,
        "tc_number": payload.tc_number,
        "barcode_value": payload.barcode_value,
        "store_name": payload.store_name,
        "items": payload.items,
        "created_at": now_iso(),
    }
    await db.loot_registry.update_one(
        {"tc_key": key}, {"$set": entry}, upsert=True
    )
    return entry


@api_router.get("/registry")
async def list_registry():
    docs = await db.loot_registry.find().sort("created_at", -1).to_list(500)
    return [_clean(d) for d in docs]


@api_router.delete("/registry")
async def clear_registry():
    await db.loot_registry.delete_many({})
    return {"success": True}


# ---------------- Quick Make: item / store photo extraction ----------------
class ExtractRequest(BaseModel):
    image_base64: str
    kind: str  # 'item' | 'store'


async def _vision_json(image_base64: str, system: str, prompt: str) -> dict:
    api_key = os.environ.get("EMERGENT_LLM_KEY")
    if not api_key:
        raise HTTPException(status_code=500, detail="LLM key not configured")
    chat = LlmChat(
        api_key=api_key,
        session_id=str(uuid.uuid4()),
        system_message=system,
    ).with_model("openai", "gpt-4o")
    image = ImageContent(image_base64=image_base64)
    resp = await chat.send_message(UserMessage(text=prompt, file_contents=[image]))
    return _parse_json(resp)


@api_router.post("/quick/extract")
async def quick_extract(payload: ExtractRequest):
    b64 = payload.image_base64 or ""
    if "," in b64 and b64.strip().startswith("data:"):
        b64 = b64.split(",", 1)[1]

    kind = (payload.kind or "item").lower()
    tiles = [b64]

    if kind == "store":
        system = (
            "You read screenshots/photos of retail store info pages and return "
            "STRICT JSON only, no markdown."
        )
        prompt = (
            "Extract store details from this image (it may be a partial crop). "
            "Return ONLY JSON with keys: store_name (string, brand only e.g. "
            "'Walmart'), store_number (string, digits only if shown), address "
            "(string, street line), city (string), state (string, 2-letter), zip "
            "(string), phone (string), manager (string, empty if not shown). Use "
            "empty strings for anything not visible in this crop."
        )
        merged = {
            "store_name": "",
            "store_number": "",
            "address": "",
            "city": "",
            "state": "",
            "zip": "",
            "phone": "",
            "manager": "",
        }
        try:
            for t in tiles:
                data = await _vision_json(t, system, prompt)
                for k in merged:
                    if not merged[k] and str(data.get(k, "")).strip():
                        merged[k] = str(data.get(k, "")).strip()
                if all(merged[k] for k in ("store_number", "address", "phone")):
                    break
        except HTTPException:
            raise
        except Exception as e:
            logger.exception("store extract failed")
            raise HTTPException(status_code=502, detail=f"OCR failed: {e}")
        return merged

    # default: item(s)
    system = (
        "You read photos/screenshots of shopping carts or product pages and "
        "return STRICT JSON only, no markdown."
    )
    prompt = (
        "Extract the purchasable product(s) shown in this image (it may be a "
        "partial crop). Return ONLY JSON with key items: an array of objects, "
        "each with name (string), price (number, the per-unit price in dollars), "
        "quantity (integer, default 1), unit_price (string, e.g. '3.09/oz' if "
        "shown else ''), upc (string, digits if shown else ''). Ignore "
        "shipping/fees/subtotals/totals. If nothing is found, return items as an "
        "empty array."
    )
    items = []
    seen = set()
    try:
        for t in tiles:
            data = await _vision_json(t, system, prompt)
            for it in data.get("items") or []:
                name = str(it.get("name", "")).strip()
                if not name:
                    continue
                key = name.lower()
                if key in seen:
                    continue
                seen.add(key)
                try:
                    price = float(it.get("price") or 0)
                except (TypeError, ValueError):
                    price = 0.0
                try:
                    qty = int(it.get("quantity") or 1)
                except (TypeError, ValueError):
                    qty = 1
                items.append(
                    {
                        "name": name,
                        "price": round(price, 2),
                        "quantity": max(1, qty),
                        "unit_price": str(it.get("unit_price", "")).strip(),
                        "upc": str(it.get("upc", "")).strip(),
                    }
                )
    except HTTPException:
        raise
    except Exception as e:
        logger.exception("item extract failed")
        raise HTTPException(status_code=502, detail=f"OCR failed: {e}")

    return {"items": items}


# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()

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
from datetime import datetime, timezone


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

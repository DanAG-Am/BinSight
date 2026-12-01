import os
import base64
import httpx
import json
from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List

app = FastAPI(title="BinSight API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "")
GEMINI_URL = (
    "https://generativelanguage.googleapis.com/v1beta/models/"
    "gemini-1.5-flash:generateContent"
)

SYSTEM_PROMPT = """You are a waste sorting expert. The user will give you an image of an item.

Respond ONLY in this exact JSON format, no markdown, no extra text:
{
  "category": "<one of: Recycle | Landfill | Compost | Hazardous | Donate>",
  "confidence": <integer 0-100>,
  "item": "<short name of the item>",
  "reason": "<1-2 sentence plain-English explanation of why it goes in that category>",
  "tips": "<one practical disposal tip>"
}"""

BULK_PROMPT = """You are a waste sorting expert. The user will give you an image of a recycling or waste bin containing multiple items.

Identify every distinct item you can see. For each one, respond with its waste category.

Respond ONLY in this exact JSON format, no markdown, no extra text:
{
  "items": [
    {
      "item": "<short name>",
      "category": "<one of: Recycle | Landfill | Compost | Hazardous | Donate>",
      "confidence": <integer 0-100>,
      "reason": "<1 sentence>",
      "contaminant": <true if this item does NOT belong in a recycling bin, false otherwise>
    }
  ],
  "summary": "<1-2 sentence overall assessment of this bin, flagging any contaminants>"
}"""


class ClassifyResponse(BaseModel):
    category: str
    confidence: int
    item: str
    reason: str
    tips: str


class BulkItem(BaseModel):
    item: str
    category: str
    confidence: int
    reason: str
    contaminant: bool


class BulkResponse(BaseModel):
    items: List[BulkItem]
    summary: str


async def call_gemini(prompt: str, mime: str, b64: str) -> str:
    """Send one image + prompt to Gemini and return the raw text response."""
    if not GEMINI_API_KEY:
        raise HTTPException(status_code=500, detail="GEMINI_API_KEY not set.")

    payload = {
        "contents": [
            {
                "parts": [
                    {"text": prompt},
                    {"inline_data": {"mime_type": mime, "data": b64}},
                ]
            }
        ]
    }

    async with httpx.AsyncClient(timeout=30) as client:
        resp = await client.post(
            GEMINI_URL,
            params={"key": GEMINI_API_KEY},
            json=payload,
        )

    if resp.status_code != 200:
        raise HTTPException(status_code=502, detail=f"Gemini error: {resp.text}")

    raw = resp.json()["candidates"][0]["content"]["parts"][0]["text"]
    return raw.strip().lstrip("```json").lstrip("```").rstrip("```").strip()


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/classify", response_model=ClassifyResponse)
async def classify(file: UploadFile = File(...)):
    image_bytes = await file.read()
    if len(image_bytes) > 10 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Image too large (max 10 MB).")

    mime = file.content_type or "image/jpeg"
    b64 = base64.b64encode(image_bytes).decode()

    raw = await call_gemini(SYSTEM_PROMPT, mime, b64)
    data = json.loads(raw)
    return ClassifyResponse(**data)


@app.post("/classify/bulk", response_model=BulkResponse)
async def classify_bulk(file: UploadFile = File(...)):
    image_bytes = await file.read()
    if len(image_bytes) > 10 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Image too large (max 10 MB).")

    mime = file.content_type or "image/jpeg"
    b64 = base64.b64encode(image_bytes).decode()

    raw = await call_gemini(BULK_PROMPT, mime, b64)
    data = json.loads(raw)
    return BulkResponse(**data)

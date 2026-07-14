from fastapi import APIRouter
from pydantic import BaseModel
from services.llm import ask_llm
import json

router = APIRouter()

class DetectRequest(BaseModel):
    text: str

class DetectResponse(BaseModel):
    is_question: bool
    confidence: str

@router.post("/detect", response_model=DetectResponse)
async def detect_question(req: DetectRequest):
    system_prompt = """You detect if a sentence is a question being asked.
Reply with ONLY valid JSON like: {"is_question": true, "confidence": "high"}
Confidence: high, medium, or low. No other text."""

    try:
        result = await ask_llm(system_prompt, f'Is this a question: "{req.text}"')
        clean = result.strip().strip('`').replace('json', '').strip()
        data = json.loads(clean)
        return DetectResponse(
            is_question=data.get("is_question", False),
            confidence=data.get("confidence", "low")
        )
    except Exception:
        return DetectResponse(is_question=False, confidence="low")
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from services.llm import ask_llm

router = APIRouter()

class SummarizeRequest(BaseModel):
    transcript: str
    meeting_title: str = "Meeting"

class SummarizeResponse(BaseModel):
    summary: str

@router.post("/summarize", response_model=SummarizeResponse)
async def summarize(req: SummarizeRequest):
    if not req.transcript.strip():
        raise HTTPException(status_code=400, detail="Transcript is empty")

    system_prompt = """You are an expert meeting summarizer.
Given a transcript, produce a summary with these sections:
1. Overview
2. Key Points Discussed
3. Questions Asked
4. Action Items
5. Conclusion
Plain text only."""

    user_message = f"Meeting: {req.meeting_title}\n\nTranscript:\n{req.transcript}"

    try:
        summary = await ask_llm(system_prompt, user_message)
        return SummarizeResponse(summary=summary)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
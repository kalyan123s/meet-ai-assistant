from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from services.llm import ask_llm

router = APIRouter()


class ChatRequest(BaseModel):
    question: str
    transcript_context: str = ""

class ChatResponse(BaseModel):
    answer: str


@router.post("/chat", response_model=ChatResponse)
async def chat(req: ChatRequest):
    if not req.question.strip():
        raise HTTPException(status_code=400, detail="Question cannot be empty")

    system_prompt = "You are an interview assistant. Answer clearly in 3-5 sentences. Ignore any names in the question. Plain text only."

    try:
        answer = await ask_llm(system_prompt, req.question)
        return ChatResponse(answer=answer)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
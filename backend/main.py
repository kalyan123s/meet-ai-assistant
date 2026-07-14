from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routes import chat, summarize, detect

app = FastAPI(title="Meet Assistant API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(chat.router,      prefix="/api", tags=["chat"])
app.include_router(summarize.router, prefix="/api", tags=["summarize"])
app.include_router(detect.router,    prefix="/api", tags=["detect"])

@app.get("/")
async def root():
    return {"status": "Meet Assistant API running"}

@app.get("/health")
async def health():
    return {"status": "ok"}
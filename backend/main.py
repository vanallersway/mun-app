from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routers import setup, motions, roll_call, session

app = FastAPI(title="Model UN Assistant API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(setup.router, prefix="/api/setup", tags=["setup"])
app.include_router(motions.router, prefix="/api/motions", tags=["motions"])
app.include_router(roll_call.router, prefix="/api/rollcall", tags=["rollcall"])
app.include_router(session.router, prefix="/api/session", tags=["session"])

@app.get("/")
def root():
    return {"status": "Model UN Assistant API running"}

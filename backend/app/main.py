from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import get_settings
from app.database import Base, SessionLocal, engine
from app.ml_engine import warmup_model
from app.routers import (
    admin_router,
    applications_router,
    auth_router,
    contact_router,
    jobs_router,
    notifications_router,
    resumes_router,
)
from app.seed import seed_database

settings = get_settings()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    warmup_model()
    yield


app = FastAPI(
    title="SkillSync AI Job & Internship Portal API",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(admin_router.router)
app.include_router(auth_router.router)
app.include_router(jobs_router.router)
app.include_router(resumes_router.router)
app.include_router(applications_router.router)
app.include_router(notifications_router.router)
app.include_router(contact_router.router)


@app.get("/api/health")
def health_check():
    return {"status": "ok", "service": "skillsync-api"}

from app.database import Base, SessionLocal, engine
from app.seed import seed_database


def main():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
        print("Database seeded successfully with 31 job/internship/hackathon listings, 17 accounts, and 6 sample resumes.")
    finally:
        db.close()


if __name__ == "__main__":
    main()

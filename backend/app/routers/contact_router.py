from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import ContactInquiry
from app.schemas import ContactInquiryCreate

router = APIRouter(prefix="/api/contact", tags=["Contact"])


@router.post("", status_code=status.HTTP_201_CREATED)
def submit_contact_inquiry(payload: ContactInquiryCreate, db: Session = Depends(get_db)):
    inquiry = ContactInquiry(
        name=payload.name.strip(),
        email=payload.email.lower().strip(),
        subject=payload.subject.strip(),
        message=payload.message.strip(),
    )
    db.add(inquiry)
    db.commit()
    return {
        "ok": True,
        "message": "Thank you for contacting SkillSync. Our support team will reply within 24 hours.",
    }

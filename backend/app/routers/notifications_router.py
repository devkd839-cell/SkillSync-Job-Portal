from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.auth import require_candidate
from app.database import get_db
from app.models import Application, Notification, User
from app.schemas import NotificationOut
from app.utils import serialize_notification

router = APIRouter(prefix="/api/notifications", tags=["Notifications"])


@router.get("", response_model=list[NotificationOut])
def list_notifications(
    db: Session = Depends(get_db),
    candidate: User = Depends(require_candidate),
):
    notifs = (
        db.query(Notification)
        .filter(Notification.user_id == candidate.id)
        .order_by(Notification.created_at.desc(), Notification.match_score.desc())
        .all()
    )
    applied_ids = {
        a.job_id
        for a in db.query(Application.job_id).filter(Application.candidate_id == candidate.id).all()
    }
    return [serialize_notification(n, applied_ids) for n in notifs if n.job and n.job.is_active]


@router.patch("/{notification_id}/read")
def mark_notification_read(
    notification_id: int,
    db: Session = Depends(get_db),
    candidate: User = Depends(require_candidate),
):
    notif = (
        db.query(Notification)
        .filter(Notification.id == notification_id, Notification.user_id == candidate.id)
        .first()
    )
    if not notif:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notification not found")
    notif.is_read = True
    db.commit()
    return {"ok": True}


@router.post("/read-all")
def mark_all_read(
    db: Session = Depends(get_db),
    candidate: User = Depends(require_candidate),
):
    db.query(Notification).filter(
        Notification.user_id == candidate.id, Notification.is_read.is_(False)
    ).update({"is_read": True})
    db.commit()
    return {"ok": True}

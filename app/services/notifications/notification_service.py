from typing import List, Optional, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_

from app.models.models import Notification, User
from app.database.redis_client import cache
from app.utils.logger import logger


async def create_notification(
    db: AsyncSession, user_id: str, title: str, body: str,
    notif_type: str = "info", metadata: Optional[Dict] = None,
) -> Notification:
    notif = Notification(
        user_id=user_id, title=title, body=body,
        notif_type=notif_type, extra_data=metadata or {},
    )
    db.add(notif)
    await db.commit()
    await db.refresh(notif)

    await _push_ws_notification(user_id, {
        "id": notif.id, "title": title, "body": body,
        "type": notif_type, "created_at": str(notif.created_at),
    })

    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if user and user.fcm_token:
        await _send_fcm(user.fcm_token, title, body)

    return notif


async def _push_ws_notification(user_id: str, data: dict):
    try:
        import json
        from app.database.redis_client import get_redis
        client = await get_redis()
        await client.publish(f"ws:notifications:{user_id}", json.dumps(data))
    except Exception as e:
        logger.warning(f"WS notification push failed: {e}")


async def _send_fcm(token: str, title: str, body: str):
    try:
        import firebase_admin
        from firebase_admin import messaging, credentials
        from app.config.settings import settings
        import os

        if not firebase_admin._apps:
            cred_path = settings.FIREBASE_CREDENTIALS_PATH
            if os.path.exists(cred_path):
                cred = credentials.Certificate(cred_path)
                firebase_admin.initialize_app(cred)
            else:
                return

        message = messaging.Message(
            notification=messaging.Notification(title=title, body=body),
            token=token,
        )
        messaging.send(message)
    except Exception as e:
        logger.warning(f"FCM send failed: {e}")


async def get_user_notifications(
    db: AsyncSession, user_id: str, page: int = 1, per_page: int = 20, unread_only: bool = False,
) -> dict:
    query = select(Notification).where(Notification.user_id == user_id)
    if unread_only:
        query = query.where(Notification.is_read == False)
    query = query.order_by(Notification.created_at.desc())

    count_result = await db.execute(
        select(Notification.id).where(
            and_(
                Notification.user_id == user_id,
                *([] if not unread_only else [Notification.is_read == False]),
            )
        )
    )
    total = len(count_result.all())

    query = query.offset((page - 1) * per_page).limit(per_page)
    result = await db.execute(query)
    notifications = result.scalars().all()

    return {
        "items": [
            {"id": n.id, "title": n.title, "body": n.body, "notif_type": n.notif_type,
             "is_read": n.is_read, "created_at": str(n.created_at)}
            for n in notifications
        ],
        "total": total, "page": page, "per_page": per_page,
        "pages": (total + per_page - 1) // per_page,
    }


async def mark_notifications_read(
    db: AsyncSession, user_id: str, notification_ids: Optional[List[str]] = None,
):
    query = select(Notification).where(
        and_(Notification.user_id == user_id, Notification.is_read == False)
    )
    if notification_ids:
        query = query.where(Notification.id.in_(notification_ids))

    result = await db.execute(query)
    for n in result.scalars().all():
        n.is_read = True
    await db.commit()


async def send_stress_alert(db: AsyncSession, user_id: str, stress_score: float):
    await create_notification(
        db, user_id,
        title="⚠️ High Stress Detected",
        body=f"Stress level at {stress_score:.0f}%. Take a 5-minute break and try a breathing exercise.",
        notif_type="warning",
        metadata={"stress_score": stress_score},
    )


async def send_achievement_notification(db: AsyncSession, user_id: str, badge_name: str, badge_emoji: str):
    await create_notification(
        db, user_id,
        title=f"{badge_emoji} Achievement Unlocked!",
        body=f"You earned the '{badge_name}' badge. Keep up the great work!",
        notif_type="achievement",
        metadata={"badge": badge_name},
    )


async def send_break_reminder(db: AsyncSession, user_id: str, minutes: int):
    await create_notification(
        db, user_id,
        title="⏰ Break Time!",
        body=f"You've been studying for {minutes} minutes. A short break improves retention!",
        notif_type="reminder",
    )

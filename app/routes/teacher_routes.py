from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_
from datetime import datetime, timedelta, timezone

from app.database.base import get_db
from app.api.deps import require_teacher
from app.models.models import User, StudentProfile, EmotionHistory
from app.services.analytics.analytics_service import get_teacher_class_analytics
from app.services.gamification_service import get_leaderboard
from app.database.redis_client import cache

router = APIRouter(prefix="/teacher", tags=["Teacher"])


@router.get("/dashboard")
async def get_teacher_dashboard(user: User = Depends(require_teacher), db: AsyncSession = Depends(get_db)):
    cache_key = f"teacher:dashboard:{user.id}"
    cached = await cache.get(cache_key)
    if cached:
        return cached

    result = await db.execute(
        select(StudentProfile, User).join(User, User.id == StudentProfile.user_id)
        .where(User.is_active == True).order_by(StudentProfile.xp.desc())
    )
    rows = result.all()

    students_data = []
    student_ids = []
    for profile, student_user in rows:
        emo_result = await db.execute(
            select(EmotionHistory).where(EmotionHistory.user_id == student_user.id)
            .order_by(EmotionHistory.created_at.desc()).limit(1)
        )
        last_emo = emo_result.scalar_one_or_none()
        is_online = (
            profile.last_active and
            (datetime.now(timezone.utc) - profile.last_active).total_seconds() < 300
        )
        students_data.append({
            "id": student_user.id,
            "name": student_user.name if not student_user.anonymous_mode else "Anonymous",
            "avatar": student_user.avatar, "xp": profile.xp, "level": profile.level,
            "streak": profile.streak, "focus_score": round(profile.focus_score, 1),
            "stress_score": round(profile.stress_score, 1),
            "current_emotion": last_emo.emotion if last_emo else "neutral",
            "is_online": is_online,
        })
        student_ids.append(student_user.id)

    class_analytics = await get_teacher_class_analytics(db, student_ids)
    online_count = sum(1 for s in students_data if s["is_online"])
    stress_alerts = [s for s in students_data if s["stress_score"] > 65]
    leaderboard = await get_leaderboard(db, limit=5)

    dashboard = {
        "total_students": len(students_data),
        "online_students": online_count,
        "average_focus": class_analytics.get("average_class_focus", 0),
        "average_stress": class_analytics.get("average_class_stress", 0),
        "students": students_data,
        "stress_alerts": stress_alerts,
        "emotion_distribution": class_analytics.get("emotion_distribution", {}),
        "leaderboard": leaderboard,
    }

    await cache.set(cache_key, dashboard, ttl=60)
    return dashboard


@router.get("/class")
async def get_class_list(
    page: int = Query(default=1, ge=1),
    per_page: int = Query(default=20, ge=1, le=100),
    user: User = Depends(require_teacher),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(StudentProfile, User).join(User, User.id == StudentProfile.user_id)
        .where(User.is_active == True).order_by(User.name)
        .offset((page - 1) * per_page).limit(per_page)
    )
    students = [
        {"id": u.id, "name": u.name, "avatar": u.avatar, "xp": p.xp, "level": p.level,
         "streak": p.streak, "focus": round(p.focus_score, 1), "stress": round(p.stress_score, 1)}
        for p, u in result.all()
    ]
    return {"students": students, "page": page, "per_page": per_page}


@router.get("/emotions")
async def get_class_emotions(
    period: str = Query(default="today"),
    user: User = Depends(require_teacher),
    db: AsyncSession = Depends(get_db),
):
    cutoff = datetime.now(timezone.utc) - timedelta(hours=24 if period == "today" else 168)
    result = await db.execute(
        select(EmotionHistory, User).join(User, User.id == EmotionHistory.user_id)
        .where(EmotionHistory.created_at >= cutoff).order_by(EmotionHistory.created_at.desc())
    )
    return [
        {"user_name": u.name if not u.anonymous_mode else "Anonymous", "emotion": e.emotion,
         "stress_score": e.stress_score, "focus_score": e.focus_score, "created_at": str(e.created_at)}
        for e, u in result.all()
    ]


@router.get("/alerts")
async def get_teacher_alerts(user: User = Depends(require_teacher), db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(StudentProfile, User).join(User, User.id == StudentProfile.user_id)
        .where(and_(User.is_active == True, StudentProfile.stress_score >= 60))
        .order_by(StudentProfile.stress_score.desc())
    )
    alerts = [
        {"user_id": u.id, "name": u.name, "avatar": u.avatar,
         "stress_score": round(p.stress_score, 1), "focus_score": round(p.focus_score, 1)}
        for p, u in result.all()
    ]
    return {"alerts": alerts, "count": len(alerts)}


@router.get("/reports")
async def get_teacher_reports(user: User = Depends(require_teacher), db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(StudentProfile).join(User, User.id == StudentProfile.user_id).where(User.is_active == True)
    )
    profiles = result.scalars().all()
    if not profiles:
        return {"message": "No students found."}

    return {
        "total_students": len(profiles),
        "average_xp": round(sum(p.xp for p in profiles) / len(profiles), 1),
        "average_streak": round(sum(p.streak for p in profiles) / len(profiles), 1),
        "average_focus": round(sum(p.focus_score for p in profiles) / len(profiles), 1),
        "average_stress": round(sum(p.stress_score for p in profiles) / len(profiles), 1),
        "total_class_study_minutes": sum(p.total_study_minutes for p in profiles),
    }

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_

from app.database.base import get_db
from app.api.deps import get_current_active_user
from app.models.models import User, StudentProfile, EmotionHistory, UserBadge, Badge, Notification
from app.schemas.schemas import UserUpdateRequest
from app.services.analytics.analytics_service import get_student_analytics
from app.services.analytics.recommendation_service import get_recommendations
from app.services.gamification_service import get_leaderboard
from app.database.redis_client import cache

router = APIRouter(prefix="/student", tags=["Student"])


@router.get("/profile")
async def get_student_profile(user: User = Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(StudentProfile).where(StudentProfile.user_id == user.id))
    profile = result.scalar_one_or_none()
    return {
        "id": user.id, "name": user.name, "email": user.email, "avatar": user.avatar,
        "college": user.college, "department": user.department, "language": user.language, "role": user.role,
        "xp": profile.xp if profile else 0,
        "level": profile.level if profile else 1,
        "streak": profile.streak if profile else 0,
        "focus_score": profile.focus_score if profile else 0.0,
        "stress_score": profile.stress_score if profile else 0.0,
        "total_study_minutes": profile.total_study_minutes if profile else 0,
        "difficulty_preference": profile.difficulty_preference if profile else "medium",
    }


@router.put("/profile")
async def update_student_profile(
    data: UserUpdateRequest,
    user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    for field, value in data.model_dump(exclude_none=True).items():
        if hasattr(user, field):
            setattr(user, field, value)
    await db.commit()
    await cache.delete(f"student:dashboard:{user.id}")
    return {"message": "Profile updated successfully."}


@router.get("/dashboard")
async def get_dashboard(user: User = Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    cache_key = f"student:dashboard:{user.id}"
    cached = await cache.get(cache_key)
    if cached:
        return cached

    result = await db.execute(select(StudentProfile).where(StudentProfile.user_id == user.id))
    profile = result.scalar_one_or_none()

    emo_result = await db.execute(
        select(EmotionHistory).where(EmotionHistory.user_id == user.id)
        .order_by(EmotionHistory.created_at.desc()).limit(10)
    )
    recent_emotions = [
        {"emotion": e.emotion, "confidence": e.confidence,
         "stress_score": e.stress_score, "focus_score": e.focus_score, "created_at": str(e.created_at)}
        for e in emo_result.scalars().all()
    ]

    analytics = await get_student_analytics(db, user.id, "weekly")
    recommendations = await get_recommendations(db, user.id, limit=4)

    badge_result = await db.execute(
        select(UserBadge, Badge).join(Badge, Badge.id == UserBadge.badge_id)
        .where(UserBadge.user_id == user.id).limit(6)
    )
    badges = [
        {"name": b.name, "emoji": b.emoji, "description": b.description, "earned_at": str(ub.earned_at)}
        for ub, b in badge_result.all()
    ]

    notif_result = await db.execute(
        select(Notification).where(and_(Notification.user_id == user.id, Notification.is_read == False))
    )
    notif_count = len(notif_result.scalars().all())

    data = {
        "user": {"id": user.id, "name": user.name, "email": user.email, "avatar": user.avatar},
        "xp": profile.xp if profile else 0,
        "level": profile.level if profile else 1,
        "streak": profile.streak if profile else 0,
        "focus_score": round(profile.focus_score, 1) if profile else 0.0,
        "stress_score": round(profile.stress_score, 1) if profile else 0.0,
        "total_study_minutes": profile.total_study_minutes if profile else 0,
        "recent_emotions": recent_emotions,
        "weekly_analytics": analytics.get("data_points", []),
        "analytics_summary": analytics.get("summary", {}),
        "insights": analytics.get("insights", []),
        "recommended_topics": recommendations,
        "badges": badges,
        "notifications_count": notif_count,
    }

    await cache.set(cache_key, data, ttl=120)
    return data


@router.get("/progress")
async def get_progress(
    period: str = Query(default="weekly", pattern="^(daily|weekly|monthly)$"),
    user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    analytics = await get_student_analytics(db, user.id, period)
    result = await db.execute(select(StudentProfile).where(StudentProfile.user_id == user.id))
    profile = result.scalar_one_or_none()
    return {
        **analytics,
        "strong_topics": profile.strong_topics if profile else [],
        "weak_topics": profile.weak_topics if profile else [],
        "overall_progress": round((profile.xp / 7500) * 100, 1) if profile else 0,
    }


@router.get("/streak")
async def get_streak(user: User = Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(StudentProfile).where(StudentProfile.user_id == user.id))
    profile = result.scalar_one_or_none()
    return {
        "streak": profile.streak if profile else 0,
        "last_active": str(profile.last_active) if profile and profile.last_active else None,
        "xp": profile.xp if profile else 0,
        "level": profile.level if profile else 1,
    }


@router.get("/badges")
async def get_badges(user: User = Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    all_badges = (await db.execute(select(Badge))).scalars().all()
    earned_result = await db.execute(select(UserBadge).where(UserBadge.user_id == user.id))
    earned_ids = {ub.badge_id for ub in earned_result.scalars().all()}
    return [
        {"id": b.id, "name": b.name, "emoji": b.emoji, "description": b.description,
         "xp_reward": b.xp_reward, "earned": b.id in earned_ids}
        for b in all_badges
    ]


@router.get("/leaderboard")
async def get_leaderboard_route(db: AsyncSession = Depends(get_db), _: User = Depends(get_current_active_user)):
    return await get_leaderboard(db, limit=10)

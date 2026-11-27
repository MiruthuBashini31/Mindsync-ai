from datetime import datetime, timedelta, timezone
from typing import List, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_

from app.models.models import User, StudentProfile, Badge, UserBadge
from app.services.notifications.notification_service import send_achievement_notification
from app.database.redis_client import cache
from app.utils.logger import logger

XP_REWARDS = {
    "quiz_easy": 10, "quiz_medium": 20, "quiz_hard": 40,
    "quiz_perfect": 50, "daily_login": 5, "streak_7": 100,
    "streak_30": 500, "course_complete": 150, "pdf_upload": 10, "chat_session": 5,
}

LEVEL_THRESHOLDS = [0, 100, 300, 600, 1000, 1500, 2200, 3000, 4000, 5500, 7500]

DEFAULT_BADGES = [
    {"name": "First Login", "emoji": "👋", "description": "Logged in for the first time", "requirement": "login_once", "xp_reward": 10},
    {"name": "Streak Master", "emoji": "🔥", "description": "7-day learning streak", "requirement": "streak_7", "xp_reward": 100},
    {"name": "Quiz Champion", "emoji": "🏆", "description": "Score 100% on any quiz", "requirement": "quiz_perfect", "xp_reward": 50},
    {"name": "Star Learner", "emoji": "⭐", "description": "Complete 10 study sessions", "requirement": "sessions_10", "xp_reward": 75},
    {"name": "Knowledge Seeker", "emoji": "📚", "description": "Complete 5 courses", "requirement": "courses_5", "xp_reward": 200},
    {"name": "Emotionally Aware", "emoji": "🧠", "description": "Use emotion detection 20 times", "requirement": "emotions_20", "xp_reward": 50},
    {"name": "Diamond Mind", "emoji": "💎", "description": "30-day streak", "requirement": "streak_30", "xp_reward": 500},
    {"name": "Mental Wellness", "emoji": "🧘", "description": "Complete 10 breathing exercises", "requirement": "breathing_10", "xp_reward": 80},
    {"name": "AI Explorer", "emoji": "🤖", "description": "50 AI chat messages", "requirement": "chat_50", "xp_reward": 60},
    {"name": "Rocket Start", "emoji": "🚀", "description": "Reach Level 5", "requirement": "level_5", "xp_reward": 150},
]


def _calculate_level(xp: int) -> tuple:
    level = 1
    for i, threshold in enumerate(LEVEL_THRESHOLDS):
        if xp >= threshold:
            level = i + 1
        else:
            break
    if level >= len(LEVEL_THRESHOLDS):
        return level, 100.0
    current_thresh = LEVEL_THRESHOLDS[level - 1]
    next_thresh = LEVEL_THRESHOLDS[level]
    progress = (xp - current_thresh) / (next_thresh - current_thresh) * 100
    return level, round(progress, 1)


async def award_xp(db: AsyncSession, user_id: str, action: str, bonus: int = 0) -> Dict[str, Any]:
    xp_amount = XP_REWARDS.get(action, 0) + bonus

    result = await db.execute(select(StudentProfile).where(StudentProfile.user_id == user_id))
    profile = result.scalar_one_or_none()
    if not profile:
        return {"xp_earned": 0, "level": 1, "level_up": False}

    old_level, _ = _calculate_level(profile.xp)
    profile.xp += xp_amount
    new_level, progress = _calculate_level(profile.xp)
    profile.level = new_level
    await db.commit()

    level_up = new_level > old_level
    if level_up:
        logger.info(f"User {user_id} leveled up to {new_level}")
        if new_level == 5:
            await check_and_award_badge(db, user_id, "level_5")

    await cache.delete(f"student:dashboard:{user_id}")

    return {
        "xp_earned": xp_amount, "total_xp": profile.xp,
        "level": new_level, "level_progress": progress, "level_up": level_up,
    }


async def update_streak(db: AsyncSession, user_id: str) -> int:
    result = await db.execute(select(StudentProfile).where(StudentProfile.user_id == user_id))
    profile = result.scalar_one_or_none()
    if not profile:
        return 0

    now = datetime.now(timezone.utc)
    last_active = profile.last_active

    if last_active:
        days_diff = (now.date() - last_active.date()).days
        if days_diff == 1:
            profile.streak += 1
        elif days_diff > 1:
            profile.streak = 1
    else:
        profile.streak = 1

    profile.last_active = now
    await db.commit()

    if profile.streak == 7:
        await check_and_award_badge(db, user_id, "streak_7")
        await award_xp(db, user_id, "streak_7")
    elif profile.streak == 30:
        await check_and_award_badge(db, user_id, "streak_30")
        await award_xp(db, user_id, "streak_30")

    return profile.streak


async def check_and_award_badge(db: AsyncSession, user_id: str, requirement: str):
    badge_result = await db.execute(select(Badge).where(Badge.requirement == requirement))
    badge = badge_result.scalar_one_or_none()
    if not badge:
        return

    existing = await db.execute(
        select(UserBadge).where(and_(UserBadge.user_id == user_id, UserBadge.badge_id == badge.id))
    )
    if existing.scalar_one_or_none():
        return

    db.add(UserBadge(user_id=user_id, badge_id=badge.id))
    await db.commit()

    result = await db.execute(select(StudentProfile).where(StudentProfile.user_id == user_id))
    profile = result.scalar_one_or_none()
    if profile:
        profile.xp += badge.xp_reward
        await db.commit()

    await send_achievement_notification(db, user_id, badge.name, badge.emoji)
    logger.info(f"Badge '{badge.name}' awarded to user {user_id}")


async def get_leaderboard(db: AsyncSession, limit: int = 10) -> List[Dict[str, Any]]:
    cache_key = "leaderboard:global"
    cached = await cache.get(cache_key)
    if cached:
        return cached

    result = await db.execute(
        select(StudentProfile, User)
        .join(User, User.id == StudentProfile.user_id)
        .where(User.anonymous_mode == False)
        .order_by(StudentProfile.xp.desc())
        .limit(limit)
    )
    rows = result.all()

    board = []
    for rank, (profile, user) in enumerate(rows, 1):
        level, progress = _calculate_level(profile.xp)
        board.append({
            "rank": rank, "user_id": user.id, "name": user.name,
            "avatar": user.avatar, "xp": profile.xp,
            "level": level, "streak": profile.streak,
        })

    await cache.set(cache_key, board, ttl=300)
    return board


async def seed_badges(db: AsyncSession):
    for badge_data in DEFAULT_BADGES:
        existing = await db.execute(select(Badge).where(Badge.name == badge_data["name"]))
        if not existing.scalar_one_or_none():
            db.add(Badge(**badge_data))
    await db.commit()

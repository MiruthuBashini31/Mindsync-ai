from datetime import datetime, timedelta, timezone
from typing import List, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_
from collections import Counter

from app.models.models import EmotionHistory, LearningHistory, QuizAttempt
from app.database.redis_client import cache


def _build_period(period: str) -> tuple:
    now = datetime.now(timezone.utc)
    if period == "daily":
        start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    elif period == "monthly":
        start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    else:
        start = now - timedelta(days=7)
    return start, now


async def get_student_analytics(db: AsyncSession, user_id: str, period: str = "weekly") -> Dict[str, Any]:
    cache_key = f"analytics:{user_id}:{period}"
    cached = await cache.get(cache_key)
    if cached:
        return cached

    start, end = _build_period(period)

    emotion_result = await db.execute(
        select(EmotionHistory).where(
            and_(EmotionHistory.user_id == user_id, EmotionHistory.created_at >= start, EmotionHistory.created_at <= end)
        ).order_by(EmotionHistory.created_at)
    )
    emotions = emotion_result.scalars().all()

    history_result = await db.execute(
        select(LearningHistory).where(
            and_(LearningHistory.user_id == user_id, LearningHistory.created_at >= start)
        ).order_by(LearningHistory.created_at)
    )
    history = history_result.scalars().all()

    quiz_result = await db.execute(
        select(QuizAttempt).where(and_(QuizAttempt.user_id == user_id, QuizAttempt.created_at >= start))
    )
    quizzes = quiz_result.scalars().all()

    day_data: Dict[str, Dict] = {}
    for e in emotions:
        day = e.created_at.strftime("%Y-%m-%d")
        if day not in day_data:
            day_data[day] = {"stress": [], "focus": [], "emotions": [], "study_minutes": 0}
        day_data[day]["stress"].append(e.stress_score)
        day_data[day]["focus"].append(e.focus_score)
        day_data[day]["emotions"].append(e.emotion)

    for h in history:
        day = h.created_at.strftime("%Y-%m-%d")
        if day not in day_data:
            day_data[day] = {"stress": [], "focus": [], "emotions": [], "study_minutes": 0}
        day_data[day]["study_minutes"] += h.duration_minutes

    data_points = []
    for day_str in sorted(day_data.keys()):
        d = day_data[day_str]
        emotion_counts = Counter(d["emotions"])
        data_points.append({
            "date": day_str,
            "avg_stress": round(sum(d["stress"]) / len(d["stress"]), 1) if d["stress"] else 0,
            "avg_focus": round(sum(d["focus"]) / len(d["focus"]), 1) if d["focus"] else 0,
            "study_minutes": d["study_minutes"],
            "dominant_emotion": emotion_counts.most_common(1)[0][0] if emotion_counts else "neutral",
        })

    all_stress = [e.stress_score for e in emotions]
    all_focus = [e.focus_score for e in emotions]
    quiz_scores = [q.score / q.max_score * 100 for q in quizzes]
    emotion_dist = Counter(e.emotion for e in emotions)

    summary = {
        "avg_stress": round(sum(all_stress) / len(all_stress), 1) if all_stress else 0,
        "avg_focus": round(sum(all_focus) / len(all_focus), 1) if all_focus else 0,
        "total_study_minutes": sum(h.duration_minutes for h in history),
        "avg_quiz_score": round(sum(quiz_scores) / len(quiz_scores), 1) if quiz_scores else 0.0,
        "total_quizzes": len(quizzes),
        "emotion_distribution": dict(emotion_dist),
        "dominant_emotion": emotion_dist.most_common(1)[0][0] if emotion_dist else "neutral",
    }

    result = {
        "period": period,
        "data_points": data_points,
        "summary": summary,
        "insights": _generate_insights(summary),
        "quiz_trend": [{"date": str(q.created_at.date()), "score": round(q.score / q.max_score * 100, 1)} for q in quizzes],
    }

    await cache.set(cache_key, result, ttl=300)
    return result


def _generate_insights(summary: Dict) -> List[str]:
    insights = []
    avg_stress = summary.get("avg_stress", 0)
    avg_focus = summary.get("avg_focus", 0)
    total_study = summary.get("total_study_minutes", 0)
    avg_quiz = summary.get("avg_quiz_score", 0)

    if avg_stress > 65:
        insights.append("⚠️ High stress levels detected this period. Consider more breaks and mindfulness exercises.")
    elif avg_stress < 30:
        insights.append("✅ Excellent stress management this period. Keep it up!")

    if avg_focus > 75:
        insights.append("🎯 Outstanding focus levels! Your learning efficiency is above average.")
    elif avg_focus < 50:
        insights.append("📉 Focus levels are low. Try the Pomodoro technique: 25 min study, 5 min break.")

    if total_study >= 420:
        insights.append(f"📚 Great study time: {total_study // 60}h {total_study % 60}m this period.")
    elif total_study < 120:
        insights.append("⏰ Study time is below target. Aim for at least 2 hours daily.")

    if avg_quiz >= 80:
        insights.append("🏆 Excellent quiz performance! Consider advancing to harder difficulty.")
    elif avg_quiz < 50:
        insights.append("📖 Quiz scores need improvement. Review weak topics with AI tutor.")

    dominant = summary.get("dominant_emotion", "neutral")
    if dominant in ("stressed", "angry"):
        insights.append(f"😰 {dominant.capitalize()} is your most frequent emotion. Mental health exercises are recommended.")
    elif dominant in ("happy", "focused", "confident"):
        insights.append(f"😊 {dominant.capitalize()} is your dominant state — a great sign for learning!")

    return insights


async def get_teacher_class_analytics(db: AsyncSession, student_ids: List[str]) -> Dict[str, Any]:
    if not student_ids:
        return {}

    now = datetime.now(timezone.utc)
    week_ago = now - timedelta(days=7)

    result = await db.execute(
        select(EmotionHistory).where(
            and_(EmotionHistory.user_id.in_(student_ids), EmotionHistory.created_at >= week_ago)
        )
    )
    emotions = result.scalars().all()
    emotion_dist = Counter(e.emotion for e in emotions)

    return {
        "emotion_distribution": dict(emotion_dist),
        "total_emotions_recorded": len(emotions),
        "average_class_stress": round(sum(e.stress_score for e in emotions) / len(emotions), 1) if emotions else 0,
        "average_class_focus": round(sum(e.focus_score for e in emotions) / len(emotions), 1) if emotions else 0,
    }

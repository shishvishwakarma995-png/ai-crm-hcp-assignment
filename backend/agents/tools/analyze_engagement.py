from langchain_core.tools import tool
from typing import Dict, Any, List, Optional
from datetime import datetime, timedelta
from sqlalchemy import desc, func

from backend.database.connection import SessionLocal
from backend.database.models import HCP, Interaction, FollowUp, EngagementScore


@tool
def analyze_engagement(
    hcp_id: int,
    analysis_period_days: int = 90
) -> Dict[str, Any]:
    """
    Analyze HCP engagement patterns and generate AI-powered recommendations.
    
    This tool performs deep analysis of an HCP's engagement history to:
    - Calculate an engagement score (0-100) based on interaction frequency,
      sentiment trends, product interest, and responsiveness
    - Identify engagement patterns and trends
    - Generate actionable recommendations for field reps
    - Detect at-risk relationships that need immediate attention
    - Suggest optimal next engagement timing and approach
    
    Args:
        hcp_id: The HCP's unique identifier
        analysis_period_days: Number of days to analyze (default: 90)
    
    Returns:
        Dict with engagement score, trend analysis, and recommendations
    """
    db = SessionLocal()
    try:
        hcp = db.query(HCP).filter(HCP.id == hcp_id, HCP.is_active == True).first()
        if not hcp:
            return {
                "success": False,
                "error": f"HCP #{hcp_id} not found"
            }

        # Analysis window
        cutoff_date = datetime.now() - timedelta(days=analysis_period_days)
        
        # Get all interactions in period
        interactions = (
            db.query(Interaction)
            .filter(
                Interaction.hcp_id == hcp_id,
                Interaction.interaction_date >= cutoff_date
            )
            .order_by(desc(Interaction.interaction_date))
            .all()
        )

        # Get all-time interactions for context
        total_interactions = (
            db.query(Interaction)
            .filter(Interaction.hcp_id == hcp_id)
            .count()
        )

        # === SCORING COMPONENTS ===
        
        # 1. Interaction Frequency Score (0-30)
        ideal_interactions_per_quarter = 6  # Every 2 weeks
        frequency_ratio = min(len(interactions) / ideal_interactions_per_quarter, 1.0)
        frequency_score = frequency_ratio * 30

        # 2. Sentiment Score (0-25)
        sentiment_scores = {
            "positive": 25, "neutral": 15, "negative": 5
        }
        if interactions:
            avg_sentiment_score = sum(
                sentiment_scores.get(i.sentiment or "neutral", 15)
                for i in interactions
            ) / len(interactions)
        else:
            avg_sentiment_score = 0
        sentiment_score = avg_sentiment_score

        # 3. Recency Score (0-25)
        recency_score = 0
        if interactions:
            days_since_last = (
                datetime.now() - interactions[0].interaction_date
            ).days
            if days_since_last <= 7:
                recency_score = 25
            elif days_since_last <= 14:
                recency_score = 20
            elif days_since_last <= 30:
                recency_score = 15
            elif days_since_last <= 60:
                recency_score = 8
            else:
                recency_score = 2

        # 4. Diversity Score (0-20) - variety of interaction types
        if interactions:
            unique_types = len(set(i.interaction_type for i in interactions))
            diversity_score = min(unique_types / 4, 1.0) * 20
        else:
            diversity_score = 0

        # Total engagement score
        total_score = round(
            frequency_score + sentiment_score + recency_score + diversity_score, 1
        )
        total_score = max(0, min(100, total_score))

        # Determine trend
        previous_score_record = (
            db.query(EngagementScore)
            .filter(EngagementScore.hcp_id == hcp_id)
            .order_by(desc(EngagementScore.calculated_at))
            .first()
        )
        
        if previous_score_record:
            score_diff = total_score - previous_score_record.score
            if score_diff > 5:
                trend = "increasing"
            elif score_diff < -5:
                trend = "decreasing"
            else:
                trend = "stable"
        else:
            trend = "new"

        # Build factors list
        factors = [
            {
                "factor": "Interaction Frequency",
                "score": round(frequency_score, 1),
                "max": 30,
                "detail": f"{len(interactions)} interactions in {analysis_period_days} days"
            },
            {
                "factor": "Sentiment Quality",
                "score": round(sentiment_score, 1),
                "max": 25,
                "detail": _get_sentiment_breakdown(interactions)
            },
            {
                "factor": "Recency",
                "score": round(recency_score, 1),
                "max": 25,
                "detail": (
                    f"Last contact: {interactions[0].interaction_date.strftime('%b %d, %Y')}"
                    if interactions else "No recent contact"
                )
            },
            {
                "factor": "Interaction Diversity",
                "score": round(diversity_score, 1),
                "max": 20,
                "detail": _get_type_breakdown(interactions)
            }
        ]

        # Generate recommendations
        recommendations = _generate_recommendations(
            hcp=hcp,
            interactions=interactions,
            total_score=total_score,
            frequency_score=frequency_score,
            sentiment_score=sentiment_score,
            recency_score=recency_score
        )

        # Product analysis
        all_products = []
        for i in interactions:
            if i.products_discussed:
                all_products.extend(i.products_discussed)
        
        product_frequency = {}
        for product in all_products:
            product_frequency[product] = product_frequency.get(product, 0) + 1
        
        top_products = sorted(
            product_frequency.items(), key=lambda x: x[1], reverse=True
        )[:5]

        # Save engagement score
        new_score = EngagementScore(
            hcp_id=hcp_id,
            score=total_score,
            trend=trend,
            factors=factors
        )
        db.add(new_score)
        db.commit()

        return {
            "success": True,
            "hcp_id": hcp_id,
            "hcp_name": hcp.name,
            "specialty": hcp.specialty,
            "tier": hcp.tier,
            "analysis_period": f"Last {analysis_period_days} days",
            "engagement_score": total_score,
            "score_breakdown": {
                "frequency": round(frequency_score, 1),
                "sentiment": round(sentiment_score, 1),
                "recency": round(recency_score, 1),
                "diversity": round(diversity_score, 1)
            },
            "trend": trend,
            "previous_score": (
                round(previous_score_record.score, 1)
                if previous_score_record else None
            ),
            "factors": factors,
            "interactions_analyzed": len(interactions),
            "total_lifetime_interactions": total_interactions,
            "top_products": [
                {"product": p, "mentions": c} for p, c in top_products
            ],
            "recommendations": recommendations,
            "risk_level": _assess_risk(total_score, recency_score),
            "message": (
                f"Engagement analysis complete for {hcp.name}. "
                f"Score: {total_score}/100 ({trend}). "
                f"Risk level: {_assess_risk(total_score, recency_score)}."
            )
        }

    except Exception as e:
        db.rollback()
        return {
            "success": False,
            "error": str(e)
        }
    finally:
        db.close()


def _get_sentiment_breakdown(interactions) -> str:
    """Get sentiment distribution as string."""
    if not interactions:
        return "No interactions"
    counts = {"positive": 0, "neutral": 0, "negative": 0}
    for i in interactions:
        counts[i.sentiment or "neutral"] = counts.get(i.sentiment or "neutral", 0) + 1
    return f"Positive: {counts['positive']}, Neutral: {counts['neutral']}, Negative: {counts['negative']}"


def _get_type_breakdown(interactions) -> str:
    """Get interaction type distribution."""
    if not interactions:
        return "No interactions"
    type_counts = {}
    for i in interactions:
        type_counts[i.interaction_type] = type_counts.get(i.interaction_type, 0) + 1
    return ", ".join(f"{k}: {v}" for k, v in type_counts.items())


def _generate_recommendations(
    hcp, interactions, total_score, frequency_score,
    sentiment_score, recency_score
) -> List[Dict[str, str]]:
    """Generate actionable recommendations."""
    recommendations = []
    
    if recency_score < 8:
        recommendations.append({
            "priority": "HIGH",
            "action": "Immediate Re-engagement",
            "detail": f"No recent contact detected. Schedule an immediate {hcp.preferred_contact_method or 'visit'} "
                     f"to re-establish relationship with Dr. {hcp.name}."
        })
    
    if frequency_score < 15:
        recommendations.append({
            "priority": "MEDIUM",
            "action": "Increase Contact Frequency",
            "detail": f"Interaction frequency is below target. Aim for bi-weekly touchpoints "
                     f"for a {hcp.tier} HCP like Dr. {hcp.name}."
        })
    
    if sentiment_score < 12:
        recommendations.append({
            "priority": "HIGH",
            "action": "Sentiment Recovery Plan",
            "detail": "Recent interactions show negative sentiment. Consider involving "
                     "a medical science liaison (MSL) or offering clinical data review."
        })
    
    if total_score >= 70:
        recommendations.append({
            "priority": "OPPORTUNITY",
            "action": "KOL Development",
            "detail": f"Dr. {hcp.name} shows high engagement. Consider involving in "
                     "advisory board, speaking opportunities, or clinical trial discussions."
        })
    
    if not recommendations:
        recommendations.append({
            "priority": "LOW",
            "action": "Maintain Relationship",
            "detail": f"Engagement with Dr. {hcp.name} is on track. Continue regular "
                     "touchpoints and maintain product discussion cadence."
        })
    
    return recommendations


def _assess_risk(total_score: float, recency_score: float) -> str:
    """Assess relationship risk level."""
    if total_score < 30 or recency_score < 5:
        return "HIGH"
    elif total_score < 60 or recency_score < 15:
        return "MEDIUM"
    else:
        return "LOW"
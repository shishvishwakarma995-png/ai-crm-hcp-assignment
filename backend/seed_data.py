"""
Seed the database with sample HCPs and interactions for demo purposes.
Run: python -m backend.seed_data
"""
import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from datetime import datetime, timedelta
from backend.database.connection import SessionLocal, create_tables
from backend.database.models import HCP, Interaction, EngagementScore
import random

SAMPLE_HCPS = [
    {
        "name": "Sarah Chen", "specialty": "Oncologist",
        "institution": "Memorial Cancer Center", "email": "s.chen@mcc.org",
        "phone": "+1-555-0101", "territory": "North", "tier": "Tier 1",
        "npi_number": "1234567890", "preferred_contact_method": "visit",
        "notes": "KOL in breast cancer. Prefers morning visits."
    },
    {
        "name": "James Patel", "specialty": "Cardiologist",
        "institution": "St. Luke's Heart Institute", "email": "j.patel@slhi.org",
        "phone": "+1-555-0102", "territory": "South", "tier": "Tier 1",
        "npi_number": "1234567891", "preferred_contact_method": "call",
        "notes": "Very busy schedule. Best reached Tuesdays."
    },
    {
        "name": "Maria Rodriguez", "specialty": "Endocrinologist",
        "institution": "Westside Diabetes Clinic", "email": "m.rodriguez@wdc.com",
        "phone": "+1-555-0103", "territory": "East", "tier": "Tier 2",
        "npi_number": "1234567892", "preferred_contact_method": "email",
        "notes": "Interested in new GLP-1 therapies."
    },
    {
        "name": "David Kim", "specialty": "Neurologist",
        "institution": "Brain Health Institute", "email": "d.kim@bhi.org",
        "phone": "+1-555-0104", "territory": "West", "tier": "Tier 2",
        "npi_number": "1234567893", "preferred_contact_method": "visit",
        "notes": "Research-focused. Interested in clinical trials."
    },
    {
        "name": "Lisa Thompson", "specialty": "General Physician",
        "institution": "Community Health Partners", "email": "l.thompson@chp.org",
        "phone": "+1-555-0105", "territory": "North", "tier": "Tier 3",
        "npi_number": "1234567894", "preferred_contact_method": "email",
        "notes": "High patient volume. Quick 10-min slots only."
    },
    {
        "name": "Robert Martinez", "specialty": "Pulmonologist",
        "institution": "Regional Respiratory Center", "email": "r.martinez@rrc.org",
        "phone": "+1-555-0106", "territory": "South", "tier": "Tier 2",
        "npi_number": "1234567895", "preferred_contact_method": "call",
        "notes": "Specialist in COPD and asthma management."
    },
    {
        "name": "Emily Watson", "specialty": "Rheumatologist",
        "institution": "Joint & Bone Clinic", "email": "e.watson@jbc.org",
        "phone": "+1-555-0107", "territory": "East", "tier": "Tier 1",
        "npi_number": "1234567896", "preferred_contact_method": "visit",
        "notes": "Advisory board member. High prescriber for biologics."
    },
    {
        "name": "Michael Brown", "specialty": "Psychiatrist",
        "institution": "Mind Wellness Center", "email": "m.brown@mwc.org",
        "phone": "+1-555-0108", "territory": "West", "tier": "Tier 3",
        "npi_number": "1234567897", "preferred_contact_method": "email",
        "notes": "Interested in CNS pipeline. Prefers digital content."
    }
]

SAMPLE_INTERACTIONS = [
    {
        "interaction_type": "visit",
        "duration_minutes": 30,
        "location": "Office",
        "products_discussed": ["Cardiomax 20mg", "OncoPure 50mg"],
        "topics_covered": ["Product Efficacy", "Clinical Trials"],
        "raw_notes": "Dr. Chen was very receptive to the new data on OncoPure. She expressed interest in enrolling patients in the Phase III trial. Discussed the favorable safety profile and agreed to prescribe for appropriate patients. Will follow up with the latest publication.",
        "sentiment": "positive",
        "summary": "Productive visit. Dr. Chen highly engaged with OncoPure trial data. Agreed to consider enrollment.",
        "key_insights": ["Interested in Phase III enrollment", "Positive about safety profile", "Requested latest publication"],
        "action_items": ["Send Phase III publication", "Schedule follow-up in 2 weeks"],
        "status": "logged"
    },
    {
        "interaction_type": "call",
        "duration_minutes": 15,
        "products_discussed": ["Cardiomax 10mg"],
        "topics_covered": ["Dosage Guidelines", "Patient Cases"],
        "raw_notes": "Brief call with Dr. Patel. He had concerns about the titration schedule for Cardiomax in elderly patients. Shared the geriatric dosing protocol. He seemed satisfied with the information and mentioned he has 5 patients ready for initiation.",
        "sentiment": "neutral",
        "summary": "Addressed dosage concerns for elderly patients. Shared geriatric protocol.",
        "key_insights": ["Concerns about elderly titration", "5 patients ready for initiation"],
        "action_items": ["Send geriatric dosing guide", "Follow up on patient outcomes"],
        "status": "logged"
    },
    {
        "interaction_type": "email",
        "products_discussed": ["DiabControl 500mg"],
        "topics_covered": ["Formulary Status", "Educational Support"],
        "raw_notes": "Sent educational materials on DiabControl mechanism of action. Dr. Rodriguez replied expressing concerns about the formulary tier status at her institution. Needs prior authorization support materials.",
        "sentiment": "neutral",
        "summary": "Email exchange regarding formulary status. PA support materials requested.",
        "key_insights": ["Formulary tier concerns", "PA support needed"],
        "action_items": ["Prepare prior authorization materials", "Connect with market access team"],
        "status": "reviewed"
    },
    {
        "interaction_type": "visit",
        "duration_minutes": 45,
        "location": "Hospital",
        "products_discussed": ["NeuroCalm XR"],
        "topics_covered": ["Clinical Trials", "Product Efficacy", "Patient Cases"],
        "raw_notes": "Extended meeting with Dr. Kim. He reviewed the NeuroCalm XR data thoroughly and asked detailed questions about the CNS penetration studies. Very interested in the mechanism of action. Requested a MSL visit for deeper scientific discussion. Showed positive intent to prescribe.",
        "sentiment": "positive",
        "summary": "Highly engaged scientific discussion. MSL visit requested for deeper clinical conversation.",
        "key_insights": ["Deep scientific interest", "Questions on CNS penetration", "MSL meeting requested"],
        "action_items": ["Arrange MSL visit", "Send CNS penetration study reprints"],
        "status": "logged"
    },
    {
        "interaction_type": "visit",
        "duration_minutes": 10,
        "location": "Clinic",
        "products_discussed": ["Cardiomax 10mg", "DiabControl 500mg"],
        "topics_covered": ["Competitive Landscape"],
        "raw_notes": "Very brief visit. Dr. Thompson was busy and could only spare 10 minutes. She mentioned she is currently satisfied with competitor products and not open to switching. Left samples and patient education materials.",
        "sentiment": "negative",
        "summary": "Brief visit. HCP not receptive. Currently using competitor products.",
        "key_insights": ["Using competitor products", "Not open to switching currently"],
        "action_items": ["Re-engage in 6 weeks with new data"],
        "status": "logged"
    }
]


def seed_database():
    """Seed the database with demo data."""
    create_tables()
    db = SessionLocal()

    try:
        # Check if already seeded
        existing = db.query(HCP).count()
        if existing > 0:
            print(f"✅ Database already has {existing} HCPs. Skipping seed.")
            return

        print("🌱 Seeding database with sample data...")

        # Insert HCPs
        hcp_objects = []
        for hcp_data in SAMPLE_HCPS:
            hcp = HCP(**hcp_data)
            db.add(hcp)
            hcp_objects.append(hcp)

        db.flush()  # Get IDs

        print(f"✅ Created {len(hcp_objects)} HCPs")

        # Insert Interactions
        base_date = datetime.now()
        interaction_count = 0

        for i, hcp in enumerate(hcp_objects):
            # Create 2-5 interactions per HCP
            num_interactions = random.randint(2, 5)
            for j in range(num_interactions):
                template_idx = (i + j) % len(SAMPLE_INTERACTIONS)
                template = SAMPLE_INTERACTIONS[template_idx].copy()

                # Vary dates
                days_ago = random.randint(1, 90)
                interaction_date = base_date - timedelta(days=days_ago)

                interaction = Interaction(
                    hcp_id=hcp.id,
                    rep_id="rep_001",
                    rep_name="Alex Johnson",
                    interaction_date=interaction_date,
                    samples_provided={},
                    materials_shared=["Product Brochure", "Clinical Reprint"],
                    follow_up_required=random.choice([True, False]),
                    **template
                )
                db.add(interaction)
                interaction_count += 1

        db.flush()
        print(f"✅ Created {interaction_count} interactions")

        # Create engagement scores
        for hcp in hcp_objects:
            score = random.uniform(30, 95)
            trend = random.choice(["increasing", "stable", "decreasing"])
            engagement = EngagementScore(
                hcp_id=hcp.id,
                score=score,
                trend=trend,
                factors=[
                    {"factor": "Frequency", "score": score * 0.3},
                    {"factor": "Sentiment", "score": score * 0.25},
                    {"factor": "Recency", "score": score * 0.25},
                    {"factor": "Diversity", "score": score * 0.2},
                ]
            )
            db.add(engagement)

        db.commit()
        print(f"✅ Created engagement scores for all HCPs")
        print("\n🎉 Database seeded successfully!")
        print(f"   HCPs: {len(hcp_objects)}")
        print(f"   Interactions: {interaction_count}")

    except Exception as e:
        db.rollback()
        print(f"❌ Seeding failed: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed_database()
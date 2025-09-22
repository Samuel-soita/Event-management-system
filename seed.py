# seed.py
from app import create_app
from app.extensions import db
from app.models import User, Event, Ticket, Payment, Feedback
from datetime import datetime, timedelta

def seed_database():
    """Populate the database with sample data"""
    app = create_app()
    
    with app.app_context():
        # Clear existing data
        print("Clearing existing data...")
        Feedback.query.delete()
        Payment.query.delete()
        Ticket.query.delete()
        Event.query.delete()
        User.query.delete()
        db.session.commit()
        
        # Create users
        print("Creating users...")
        admin_user = User(
            username="admin",
            email="admin@eventify.com",
            role="admin"
        )
        admin_user.set_password("admin123")
        
        user1 = User(
            username="john_doe",
            email="john@example.com",
            role="user"
        )
        user1.set_password("password123")
        
        user2 = User(
            username="jane_smith",
            email="jane@example.com",
            role="user"
        )
        user2.set_password("password123")
        
        user3 = User(
            username="mike_wilson",
            email="mike@example.com",
            role="user"
        )
        user3.set_password("password123")
        
        users = [admin_user, user1, user2, user3]
        for user in users:
            db.session.add(user)
        db.session.commit()
        
        # Create events
        print("Creating events...")
        events = [
            Event(
                title="Tech Conference 2024",
                description="Annual technology conference featuring latest innovations",
                location="Nairobi Convention Center",
                start_time=datetime.now() + timedelta(days=7),
                end_time=datetime.now() + timedelta(days=7, hours=8)
            ),
            Event(
                title="Music Festival",
                description="Live music performance with local and international artists",
                location="Carnivore Grounds",
                start_time=datetime.now() + timedelta(days=14),
                end_time=datetime.now() + timedelta(days=14, hours=12)
            ),
            Event(
                title="Startup Pitch Competition",
                description="Entrepreneurs pitch their ideas to investors",
                location="iHub Nairobi",
                start_time=datetime.now() + timedelta(days=21),
                end_time=datetime.now() + timedelta(days=21, hours=6)
            ),
            Event(
                title="Art Exhibition",
                description="Contemporary art exhibition featuring African artists",
                location="National Museum of Kenya",
                start_time=datetime.now() + timedelta(days=30),
                end_time=datetime.now() + timedelta(days=37)  # Week-long exhibition
            )
        ]
        
        for event in events:
            db.session.add(event)
        db.session.commit()
        
        # Create tickets
        print("Creating tickets...")
        tickets = [
            # User 1 tickets
            Ticket(event_id=1, user_id=2, price=1500.00, status="paid"),
            Ticket(event_id=2, user_id=2, price=2500.00, status="pending"),
            
            # User 2 tickets
            Ticket(event_id=1, user_id=3, price=1500.00, status="paid"),
            Ticket(event_id=3, user_id=3, price=800.00, status="paid"),
            Ticket(event_id=4, user_id=3, price=500.00, status="pending"),
            
            # User 3 tickets
            Ticket(event_id=2, user_id=4, price=2500.00, status="paid"),
            Ticket(event_id=4, user_id=4, price=500.00, status="paid"),
        ]
        
        for ticket in tickets:
            db.session.add(ticket)
        db.session.commit()
        
        # Create payments
        print("Creating payments...")
        payments = [
            Payment(
                ticket_id=1, user_id=2, amount=1500.00, status="completed",
                transaction_code="MPESA-1-2-001"
            ),
            Payment(
                ticket_id=3, user_id=3, amount=1500.00, status="completed",
                transaction_code="MPESA-3-3-002"
            ),
            Payment(
                ticket_id=4, user_id=3, amount=800.00, status="completed",
                transaction_code="MPESA-4-3-003"
            ),
            Payment(
                ticket_id=6, user_id=4, amount=2500.00, status="completed",
                transaction_code="MPESA-6-4-004"
            ),
            Payment(
                ticket_id=7, user_id=4, amount=500.00, status="completed",
                transaction_code="MPESA-7-4-005"
            ),
        ]
        
        for payment in payments:
            db.session.add(payment)
        db.session.commit()
        
        # Create feedback
        print("Creating feedback...")
        feedbacks = [
            Feedback(
                user_id=2, event_id=1,
                message="Great conference! The speakers were very knowledgeable."
            ),
            Feedback(
                user_id=3, event_id=1,
                message="Well organized event. Looking forward to next year's edition."
            ),
            Feedback(
                user_id=4, event_id=2,
                message="Amazing performances! The sound quality could be better though."
            ),
            Feedback(
                user_id=3, event_id=3,
                message="Inspiring pitches. Met some great investors."
            ),
            Feedback(
                user_id=4, event_id=4,
                message="Beautiful artwork. The exhibition was well curated."
            ),
            Feedback(
                user_id=2, event_id=None,
                message="The booking platform is easy to use. Great job!"
            ),
        ]
        
        for feedback in feedbacks:
            db.session.add(feedback)
        db.session.commit()
        
        print("Database seeded successfully!")
        print("\nSample Data Summary:")
        print(f"- Users: {len(users)} (1 admin, 3 regular users)")
        print(f"- Events: {len(events)}")
        print(f"- Tickets: {len(tickets)}")
        print(f"- Payments: {len(payments)}")
        print(f"- Feedback entries: {len(feedbacks)}")
        
        print("\nDefault Login Credentials:")
        print("Admin: admin@eventify.com / admin123")
        print("User 1: john@example.com / password123")
        print("User 2: jane@example.com / password123")
        print("User 3: mike@example.com / password123")

if __name__ == "__main__":
    seed_database()
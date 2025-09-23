# seed.py
from app import create_app
from app.extensions import db
from app.models import User, Event, Ticket, Payment, Feedback
from datetime import datetime, timedelta
import os

def setup_database():
    """Ensure database tables exist with correct schema"""
    app = create_app()
    
    with app.app_context():
        # Delete existing database file to start fresh
        db_path = app.config.get('SQLALCHEMY_DATABASE_URI', '').replace('sqlite:///', '')
        if db_path and os.path.exists(db_path):
            print(f"Removing existing database: {db_path}")
            os.remove(db_path)
        
        # Create all tables
        print("Creating database tables...")
        db.create_all()
        
        # Verify tables were created
        from sqlalchemy import inspect
        inspector = inspect(db.engine)
        tables = inspector.get_table_names()
        print("Tables created:", tables)
        
        if 'event' in tables:
            columns = [col['name'] for col in inspector.get_columns('event')]
            print("Event table columns:", columns)
        
        return True

def seed_database():
    """Populate the database with sample data"""
    app = create_app()
    
    with app.app_context():
        # First, setup the database
        if not setup_database():
            print("Failed to setup database!")
            return
        
        # Clear existing data (though database should be fresh)
        print("Clearing any existing data...")
        try:
            Feedback.query.delete()
            Payment.query.delete()
            Ticket.query.delete()
            Event.query.delete()
            User.query.delete()
            db.session.commit()
        except Exception as e:
            print(f"Note: {e}")
            db.session.rollback()
        
        # Create users
        print("Creating users...")
        users_data = [
            {
                "username": "admin",
                "email": "admin@eventify.com",
                "role": "admin",
                "password": "admin123"
            },
            {
                "username": "john_doe", 
                "email": "john@example.com",
                "role": "user",
                "password": "password123"
            },
            {
                "username": "jane_smith",
                "email": "jane@example.com", 
                "role": "user",
                "password": "password123"
            },
            {
                "username": "mike_wilson",
                "email": "mike@example.com",
                "role": "user", 
                "password": "password123"
            },
            {
                "username": "event_organizer",
                "email": "organizer@events.com",
                "role": "user",
                "password": "password123"
            }
        ]
        
        users = []
        for user_data in users_data:
            user = User(
                username=user_data["username"],
                email=user_data["email"],
                role=user_data["role"]
            )
            user.set_password(user_data["password"])
            users.append(user)
            db.session.add(user)
        
        db.session.commit()
        print(f"Created {len(users)} users")
        
        # Create events - using only basic columns to avoid schema issues
        print("Creating events...")
        events_data = [
            {
                "title": "Tech Conference 2024",
                "description": "Annual technology conference featuring latest innovations",
                "location": "Nairobi Convention Center",
                "start_time": datetime.now() + timedelta(days=7),
                "end_time": datetime.now() + timedelta(days=7, hours=8),
                "organizer_id": users[4].id  # event_organizer
            },
            {
                "title": "Music Festival",
                "description": "Live music performance with local artists",
                "location": "Carnivore Grounds", 
                "start_time": datetime.now() + timedelta(days=14),
                "end_time": datetime.now() + timedelta(days=14, hours=12),
                "organizer_id": users[4].id
            },
            {
                "title": "Startup Pitch Competition",
                "description": "Entrepreneurs pitch ideas to investors",
                "location": "iHub Nairobi",
                "start_time": datetime.now() + timedelta(days=21),
                "end_time": datetime.now() + timedelta(days=21, hours=6),
                "organizer_id": users[0].id  # admin
            }
        ]
        
        events = []
        for event_data in events_data:
            # Try to create event with minimal required fields first
            event = Event(
                title=event_data["title"],
                description=event_data["description"],
                location=event_data["location"],
                start_time=event_data["start_time"],
                end_time=event_data["end_time"],
                organizer_id=event_data["organizer_id"]
            )
            
            # Try to add optional fields if they exist in the model
            try:
                # These will only be added if the columns exist
                if hasattr(Event, 'category'):
                    event.category = "General"
                if hasattr(Event, 'price'):
                    event.price = 1000.00
                if hasattr(Event, 'capacity'):
                    event.capacity = 100
            except Exception as e:
                print(f"Note: Could not set optional fields: {e}")
            
            events.append(event)
            db.session.add(event)
        
        db.session.commit()
        print(f"Created {len(events)} events")
        
        # Create tickets
        print("Creating tickets...")
        tickets_data = [
            # User 1 tickets
            {"event_id": 1, "user_id": 2, "price": 1500.00, "status": "paid"},
            {"event_id": 2, "user_id": 2, "price": 2500.00, "status": "pending"},
            
            # User 2 tickets  
            {"event_id": 1, "user_id": 3, "price": 1500.00, "status": "paid"},
            {"event_id": 3, "user_id": 3, "price": 800.00, "status": "paid"},
            
            # User 3 tickets
            {"event_id": 2, "user_id": 4, "price": 2500.00, "status": "paid"},
        ]
        
        for ticket_data in tickets_data:
            ticket = Ticket(
                event_id=ticket_data["event_id"],
                user_id=ticket_data["user_id"],
                price=ticket_data["price"],
                status=ticket_data["status"]
            )
            db.session.add(ticket)
        
        db.session.commit()
        print(f"Created {len(tickets_data)} tickets")
        
        # Create payments
        print("Creating payments...")
        payments_data = [
            {"ticket_id": 1, "user_id": 2, "amount": 1500.00, "status": "completed", "transaction_code": "MPESA001"},
            {"ticket_id": 3, "user_id": 3, "amount": 1500.00, "status": "completed", "transaction_code": "MPESA002"},
            {"ticket_id": 4, "user_id": 3, "amount": 800.00, "status": "completed", "transaction_code": "MPESA003"},
            {"ticket_id": 5, "user_id": 4, "amount": 2500.00, "status": "completed", "transaction_code": "MPESA004"},
        ]
        
        for payment_data in payments_data:
            payment = Payment(
                ticket_id=payment_data["ticket_id"],
                user_id=payment_data["user_id"],
                amount=payment_data["amount"],
                status=payment_data["status"],
                transaction_code=payment_data["transaction_code"]
            )
            db.session.add(payment)
        
        db.session.commit()
        print(f"Created {len(payments_data)} payments")
        
        # Create feedback
        print("Creating feedback...")
        feedback_data = [
            {"user_id": 2, "event_id": 1, "message": "Great conference! Very informative."},
            {"user_id": 3, "event_id": 1, "message": "Well organized event. Enjoyed it!"},
            {"user_id": 4, "event_id": 2, "message": "Amazing performances!"},
            {"user_id": 3, "event_id": 3, "message": "Inspiring pitches from startups."},
        ]
        
        for fb_data in feedback_data:
            feedback = Feedback(
                user_id=fb_data["user_id"],
                event_id=fb_data["event_id"],
                message=fb_data["message"]
            )
            db.session.add(feedback)
        
        db.session.commit()
        print(f"Created {len(feedback_data)} feedback entries")
        
        # Success message
        print("\n" + "="*50)
        print("DATABASE SEEDED SUCCESSFULLY!")
        print("="*50)
        
        print("\nSample Data Summary:")
        print(f"- Users: {len(users)}")
        print(f"- Events: {len(events)}")
        print(f"- Tickets: {len(tickets_data)}")
        print(f"- Payments: {len(payments_data)}")
        print(f"- Feedback entries: {len(feedback_data)}")
        
        print("\nLogin Credentials:")
        print("Admin: admin@eventify.com / admin123")
        print("User 1: john@example.com / password123") 
        print("User 2: jane@example.com / password123")
        print("User 3: mike@example.com / password123")
        print("Organizer: organizer@events.com / password123")
        
        print("\nNext steps:")
        print("1. Start your Flask application")
        print("2. Visit http://localhost:5000")
        print("3. Login with the credentials above")

if __name__ == "__main__":
    seed_database()
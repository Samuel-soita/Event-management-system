# seed.py
from app import create_app
from app.extensions import db
from app.models import User, Event, Ticket, Payment, Feedback
from datetime import datetime, timedelta
import os
import secrets
import hashlib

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
        
        if 'ticket' in tables:
            columns = [col['name'] for col in inspector.get_columns('ticket')]
            print("Ticket table columns:", columns)
        
        return True

def generate_qr_data(ticket_id, user_id, event_id):
    """Generate unique QR code data for a ticket"""
    unique_string = f"{ticket_id}-{user_id}-{event_id}-{secrets.token_hex(8)}"
    return f"TICKET-{hashlib.md5(unique_string.encode()).hexdigest()[:16].upper()}"

def seed_database():
    """Populate the database with sample data including QR codes"""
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
            },
            {
                "username": "sarah_jones",
                "email": "sarah@example.com",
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
        
        # Create events with complete data
        print("Creating events...")
        events_data = [
            {
                "title": "Tech Conference 2024",
                "description": "Annual technology conference featuring latest innovations in AI, Web Development, and Cloud Computing. Join industry leaders for a day of learning and networking.",
                "location": "Nairobi Convention Center",
                "start_time": datetime.now() + timedelta(days=7),
                "end_time": datetime.now() + timedelta(days=7, hours=8),
                "category": "conference",
                "price": 1500.00,
                "capacity": 200,
                "organizer_id": users[4].id,  # event_organizer
                "is_featured": True,
                "tags": "tech,conference,innovation,programming"
            },
            {
                "title": "Summer Music Festival",
                "description": "Live music performance with top local artists. Food, drinks, and amazing vibes for a perfect summer day.",
                "location": "Carnivore Grounds", 
                "start_time": datetime.now() + timedelta(days=14),
                "end_time": datetime.now() + timedelta(days=14, hours=12),
                "category": "concert",
                "price": 2500.00,
                "capacity": 500,
                "organizer_id": users[4].id,
                "is_featured": True,
                "tags": "music,festival,summer,entertainment"
            },
            {
                "title": "Startup Pitch Competition",
                "description": "Entrepreneurs pitch innovative ideas to investors. Great opportunity for networking and funding.",
                "location": "iHub Nairobi",
                "start_time": datetime.now() + timedelta(days=21),
                "end_time": datetime.now() + timedelta(days=21, hours=6),
                "category": "networking",
                "price": 800.00,
                "capacity": 100,
                "organizer_id": users[0].id,  # admin
                "tags": "startup,pitch,investment,business"
            },
            {
                "title": "Web Development Workshop",
                "description": "Hands-on workshop covering React, Node.js, and modern web development practices.",
                "location": "Moringa School",
                "start_time": datetime.now() + timedelta(days=5),
                "end_time": datetime.now() + timedelta(days=5, hours=6),
                "category": "workshop",
                "price": 1200.00,
                "capacity": 50,
                "organizer_id": users[4].id,
                "tags": "webdev,react,programming,workshop"
            },
            {
                "title": "Data Science Meetup",
                "description": "Monthly meetup for data science enthusiasts. Presentations and networking.",
                "location": "Nairobi Garage",
                "start_time": datetime.now() + timedelta(days=3),
                "end_time": datetime.now() + timedelta(days=3, hours=3),
                "category": "meetup",
                "price": 500.00,
                "capacity": 80,
                "organizer_id": users[0].id,
                "tags": "datascience,ai,ml,analytics"
            }
        ]
        
        events = []
        for event_data in events_data:
            event = Event(
                title=event_data["title"],
                description=event_data["description"],
                location=event_data["location"],
                start_time=event_data["start_time"],
                end_time=event_data["end_time"],
                category=event_data["category"],
                price=event_data["price"],
                capacity=event_data["capacity"],
                organizer_id=event_data["organizer_id"],
                is_featured=event_data.get("is_featured", False),
                tags=event_data.get("tags", "")
            )
            
            events.append(event)
            db.session.add(event)
        
        db.session.commit()
        print(f"Created {len(events)} events")
        
        # Create tickets with QR codes
        print("Creating tickets with QR codes...")
        tickets_data = [
            # User 1 (john_doe) tickets
            {"event_id": 1, "user_id": 2, "price": 1500.00, "status": "paid"},
            {"event_id": 2, "user_id": 2, "price": 2500.00, "status": "pending"},
            {"event_id": 4, "user_id": 2, "price": 1200.00, "status": "paid"},
            
            # User 2 (jane_smith) tickets  
            {"event_id": 1, "user_id": 3, "price": 1500.00, "status": "paid"},
            {"event_id": 3, "user_id": 3, "price": 800.00, "status": "paid"},
            {"event_id": 5, "user_id": 3, "price": 500.00, "status": "paid"},
            
            # User 3 (mike_wilson) tickets
            {"event_id": 2, "user_id": 4, "price": 2500.00, "status": "paid"},
            {"event_id": 4, "user_id": 4, "price": 1200.00, "status": "paid"},
            
            # User 4 (event_organizer) tickets
            {"event_id": 1, "user_id": 5, "price": 0.00, "status": "paid"},  # Free ticket for organizer
            {"event_id": 2, "user_id": 5, "price": 0.00, "status": "paid"},
            
            # User 5 (sarah_jones) tickets
            {"event_id": 3, "user_id": 6, "price": 800.00, "status": "pending"},
            {"event_id": 5, "user_id": 6, "price": 500.00, "status": "paid"},
        ]
        
        tickets = []
        for i, ticket_data in enumerate(tickets_data, 1):
            ticket = Ticket(
                event_id=ticket_data["event_id"],
                user_id=ticket_data["user_id"],
                price=ticket_data["price"],
                status=ticket_data["status"],
                qr_data=generate_qr_data(i, ticket_data["user_id"], ticket_data["event_id"])
            )
            tickets.append(ticket)
            db.session.add(ticket)
        
        db.session.commit()
        print(f"Created {len(tickets)} tickets with QR codes")
        
        # Create payments for paid tickets
        print("Creating payments...")
        payments_data = [
            {"ticket_id": 1, "user_id": 2, "amount": 1500.00, "status": "completed", "transaction_code": "MPESA001"},
            {"ticket_id": 3, "user_id": 2, "amount": 1200.00, "status": "completed", "transaction_code": "MPESA002"},
            {"ticket_id": 4, "user_id": 3, "amount": 1500.00, "status": "completed", "transaction_code": "MPESA003"},
            {"ticket_id": 5, "user_id": 3, "amount": 800.00, "status": "completed", "transaction_code": "MPESA004"},
            {"ticket_id": 6, "user_id": 3, "amount": 500.00, "status": "completed", "transaction_code": "MPESA005"},
            {"ticket_id": 7, "user_id": 4, "amount": 2500.00, "status": "completed", "transaction_code": "MPESA006"},
            {"ticket_id": 8, "user_id": 4, "amount": 1200.00, "status": "completed", "transaction_code": "MPESA007"},
            {"ticket_id": 9, "user_id": 5, "amount": 0.00, "status": "completed", "transaction_code": "FREE001"},
            {"ticket_id": 10, "user_id": 5, "amount": 0.00, "status": "completed", "transaction_code": "FREE002"},
            {"ticket_id": 12, "user_id": 6, "amount": 500.00, "status": "completed", "transaction_code": "MPESA008"},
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
            {"user_id": 2, "event_id": 1, "message": "Great conference! Very informative sessions about AI and cloud computing."},
            {"user_id": 3, "event_id": 1, "message": "Well organized event. The speakers were knowledgeable and engaging!"},
            {"user_id": 4, "event_id": 2, "message": "Amazing performances! The sound quality was excellent."},
            {"user_id": 3, "event_id": 3, "message": "Inspiring pitches from startups. Made great connections with investors."},
            {"user_id": 2, "event_id": 4, "message": "Practical workshop. Learned a lot about React best practices."},
            {"user_id": 6, "event_id": 5, "message": "Great meetup! The presentations on machine learning were insightful."},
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
        
        # Success message with detailed information
        print("\n" + "="*60)
        print("DATABASE SEEDED SUCCESSFULLY! 🎉")
        print("="*60)
        
        print("\n📊 Sample Data Summary:")
        print(f"👥 Users: {len(users)}")
        print(f"🎪 Events: {len(events)}")
        print(f"🎫 Tickets: {len(tickets)} (all with QR codes)")
        print(f"💳 Payments: {len(payments_data)}")
        print(f"💬 Feedback entries: {len(feedback_data)}")
        
        print("\n🔐 Login Credentials:")
        print("Admin:      admin@eventify.com / admin123")
        print("User 1:     john@example.com / password123") 
        print("User 2:     jane@example.com / password123")
        print("User 3:     mike@example.com / password123")
        print("Organizer:  organizer@events.com / password123")
        print("User 4:     sarah@example.com / password123")
        
        print("\n🎫 Sample Ticket QR Data:")
        for i, ticket in enumerate(tickets[:3], 1):  # Show first 3 tickets as examples
            print(f"Ticket {i}: {ticket.qr_data}")
        
        print("\n🚀 Next steps:")
        print("1. Start your Flask application: flask run")
        print("2. Start your React frontend: npm run dev")
        print("3. Visit http://localhost:3000")
        print("4. Login with the credentials above")
        print("5. Check the 'Tickets' page to see QR codes in action!")
        
        print("\n💡 Testing Tips:")
        print("- Login as 'john@example.com' to see multiple tickets")
        print("- Check different ticket statuses (paid, pending)")
        print("- QR codes are scan-ready and unique for each ticket")

if __name__ == "__main__":
    seed_database()
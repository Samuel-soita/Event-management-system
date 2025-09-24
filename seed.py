# seed.py
from app import create_app
from app.extensions import db
from app.models import User, Event, Ticket, Payment
from datetime import datetime, timedelta
import os
import secrets
import hashlib

def setup_database():
    """Ensure database tables exist with correct schema"""
    app = create_app()
    with app.app_context():
        db_path = app.config.get('SQLALCHEMY_DATABASE_URI', '').replace('sqlite:///', '')
        if db_path and os.path.exists(db_path):
            print(f"Removing existing database: {db_path}")
            os.remove(db_path)
        print("Creating database tables...")
        db.create_all()
        from sqlalchemy import inspect
        inspector = inspect(db.engine)
        tables = inspector.get_table_names()
        print("Tables created:", tables)
        if 'ticket' in tables:
            print("Ticket table columns:", [col['name'] for col in inspector.get_columns('ticket')])
        return True

def generate_qr_data(ticket_id, user_id, event_id):
    """Generate unique QR code data for a ticket"""
    unique_string = f"{ticket_id}-{user_id}-{event_id}-{secrets.token_hex(8)}"
    return f"TICKET-{hashlib.md5(unique_string.encode()).hexdigest()[:16].upper()}"

def create_users():
    users_data = [
        {"username": "admin", "email": "admin@eventify.com", "role": "admin", "password": "admin123", "phone_number": "254700000001"},
        {"username": "john_doe", "email": "john@example.com", "role": "user", "password": "password123", "phone_number": "254700000002"},
        {"username": "jane_smith", "email": "jane@example.com", "role": "user", "password": "password123", "phone_number": "254700000003"},
        {"username": "mike_wilson", "email": "mike@example.com", "role": "user", "password": "password123", "phone_number": "254700000004"},
        {"username": "event_organizer", "email": "organizer@events.com", "role": "user", "password": "password123", "phone_number": "254700000005"},
        {"username": "sarah_jones", "email": "sarah@example.com", "role": "user", "password": "password123", "phone_number": "254700000006"}
    ]
    users = []
    for u in users_data:
        try:
            user = User(
                username=u["username"],
                email=u["email"],
                role=u["role"],
                phone_number=u["phone_number"]
            )
            user.set_password(u["password"])
            db.session.add(user)
            users.append(user)
        except Exception as e:
            print(f"Error creating user {u['username']}: {e}")
    db.session.commit()
    print(f"Created {len(users)} users")
    return users

def create_events(users):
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
            "organizer_id": users[4].id,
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
            "organizer_id": users[0].id,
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
    for e in events_data:
        try:
            event = Event(**e)
            db.session.add(event)
            events.append(event)
        except Exception as exc:
            print(f"Error creating event {e['title']}: {exc}")
    db.session.commit()
    print(f"Created {len(events)} events")
    return events

def create_tickets(users, events):
    tickets_data = [
        {"event_id": events[0].id, "user_id": users[1].id, "price": 1500.00, "status": "confirmed"},
        {"event_id": events[1].id, "user_id": users[1].id, "price": 2500.00, "status": "confirmed"},
        {"event_id": events[3].id, "user_id": users[1].id, "price": 1200.00, "status": "confirmed"},
        {"event_id": events[0].id, "user_id": users[2].id, "price": 1500.00, "status": "confirmed"},
        {"event_id": events[2].id, "user_id": users[2].id, "price": 800.00, "status": "paid"},
        {"event_id": events[4].id, "user_id": users[2].id, "price": 500.00, "status": "paid"},
        {"event_id": events[1].id, "user_id": users[3].id, "price": 2500.00, "status": "confirmed"},
        {"event_id": events[3].id, "user_id": users[3].id, "price": 1200.00, "status": "paid"},
        {"event_id": events[0].id, "user_id": users[4].id, "price": 0.00, "status": "paid"},
        {"event_id": events[1].id, "user_id": users[4].id, "price": 0.00, "status": "paid"},
        {"event_id": events[2].id, "user_id": users[5].id, "price": 800.00, "status": "pending"},
        {"event_id": events[4].id, "user_id": users[5].id, "price": 500.00, "status": "paid"},
    ]
    tickets = []
    for i, t in enumerate(tickets_data, 1):
        try:
            ticket = Ticket(
                event_id=t["event_id"],
                user_id=t["user_id"],
                price=t["price"],
                status=t["status"],
                qr_data=generate_qr_data(i, t["user_id"], t["event_id"])
            )
            db.session.add(ticket)
            tickets.append(ticket)
        except Exception as exc:
            print(f"Error creating ticket for user {t['user_id']}: {exc}")
    db.session.commit()
    print(f"Created {len(tickets)} tickets")
    return tickets

def create_payments(tickets):
    payments_data = [
        {"ticket_idx": 0, "amount": 1500.00, "status": "completed", "transaction_code": "MPESA001"},
        {"ticket_idx": 2, "amount": 1200.00, "status": "completed", "transaction_code": "MPESA002"},
        {"ticket_idx": 3, "amount": 1500.00, "status": "completed", "transaction_code": "MPESA003"},
        {"ticket_idx": 4, "amount": 800.00, "status": "completed", "transaction_code": "MPESA004"},
        {"ticket_idx": 5, "amount": 500.00, "status": "completed", "transaction_code": "MPESA005"},
        {"ticket_idx": 6, "amount": 2500.00, "status": "completed", "transaction_code": "MPESA006"},
        {"ticket_idx": 7, "amount": 1200.00, "status": "completed", "transaction_code": "MPESA007"},
        {"ticket_idx": 8, "amount": 0.00, "status": "completed", "transaction_code": "FREE001"},
        {"ticket_idx": 9, "amount": 0.00, "status": "completed", "transaction_code": "FREE002"},
        {"ticket_idx": 11, "amount": 500.00, "status": "completed", "transaction_code": "MPESA008"},
    ]
    payments = []
    for p in payments_data:
        ticket = tickets[p["ticket_idx"]]
        try:
            payment = Payment(
                ticket_id=ticket.id,
                user_id=ticket.user_id,
                event_id=ticket.event_id,
                amount=p["amount"],
                status=p["status"],
                transaction_code=p["transaction_code"],
                created_at=datetime.utcnow(),
                updated_at=datetime.utcnow()
            )
            db.session.add(payment)
            payments.append(payment)
        except Exception as exc:
            print(f"Error creating payment for ticket {ticket.id}: {exc}")
    db.session.commit()
    print(f"Created {len(payments)} payments")
    return payments

def seed_database():
    app = create_app()
    with app.app_context():
        setup_database()
        print("Seeding data...")
        users = create_users()
        events = create_events(users)
        tickets = create_tickets(users, events)
        payments = create_payments(tickets)
        print("\n🎉 Database seeding complete!")

if __name__ == "__main__":
    seed_database()

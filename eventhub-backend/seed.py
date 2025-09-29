# seed.py
from app import create_app
from app.extensions import db
from app.models import User, Event, Ticket, Payment, Notification
from datetime import datetime, timedelta, timezone
import os
import secrets
import hashlib

# -------------------- UTILS -------------------- #
def generate_qr_data(ticket_id, user_id, event_id):
    """Generate unique QR code data for a ticket"""
    unique_string = f"{ticket_id}-{user_id}-{event_id}-{secrets.token_hex(8)}"
    return f"TICKET-{hashlib.md5(unique_string.encode()).hexdigest()[:16].upper()}"

def generate_transaction_code():
    """Generate unique transaction code"""
    return f"TXN-{secrets.token_hex(4).upper()}"

# -------------------- DATABASE SETUP -------------------- #
def setup_database():
    """Ensure database tables exist with correct schema (SQLite only)"""
    app = create_app()
    with app.app_context():
        db_uri = app.config.get('SQLALCHEMY_DATABASE_URI', '')
        
        # Only delete/recreate for SQLite databases
        if db_uri.startswith('sqlite:///'):
            db_path = db_uri.replace('sqlite:///', '')
            if db_path and os.path.exists(db_path):
                print(f"Removing existing database: {db_path}")
                os.remove(db_path)
            print("Creating database tables...")
            db.create_all()
        else:
            print("PostgreSQL detected - skipping database recreation (tables already exist from migrations)")
        
        from sqlalchemy import inspect
        inspector = inspect(db.engine)
        tables = inspector.get_table_names()
        print("Tables available:", tables)
        return True

# -------------------- SEED USERS -------------------- #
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
        existing_user = User.query.filter_by(email=u["email"]).first()
        if existing_user:
            print(f"User {u['email']} already exists, skipping...")
            users.append(existing_user)
            continue
        user = User(
            username=u["username"],
            email=u["email"],
            role=u["role"],
            phone_number=u["phone_number"]
        )
        user.set_password(u["password"])
        db.session.add(user)
        users.append(user)
    db.session.commit()
    print(f"Users in DB: {[u.email for u in users]}")
    return users

# -------------------- SEED EVENTS -------------------- #
def create_events(users):
    events_data = [
        {
            "title": "Tech Conference 2024",
            "description": "Annual technology conference featuring latest innovations in AI, Web Development, and Cloud Computing.",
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
            "description": "Live music performance with top local artists. Food, drinks, and amazing vibes.",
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
            "description": "Entrepreneurs pitch innovative ideas to investors.",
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
        existing_event = Event.query.filter_by(title=e["title"]).first()
        if existing_event:
            print(f"Event '{e['title']}' already exists, skipping...")
            events.append(existing_event)
            continue
        event = Event(**e)
        db.session.add(event)
        events.append(event)
    db.session.commit()
    print(f"Events in DB: {[e.title for e in events]}")
    return events

# -------------------- SEED TICKETS -------------------- #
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
        existing_ticket = Ticket.query.filter_by(user_id=t["user_id"], event_id=t["event_id"]).first()
        if existing_ticket:
            print(f"Ticket for user {t['user_id']} and event {t['event_id']} already exists, skipping...")
            tickets.append(existing_ticket)
            continue
        ticket = Ticket(
            event_id=t["event_id"],
            user_id=t["user_id"],
            price=t["price"],
            status=t["status"],
            qr_data=generate_qr_data(i, t["user_id"], t["event_id"])
        )
        db.session.add(ticket)
        tickets.append(ticket)
    db.session.commit()
    print(f"Tickets in DB: {len(tickets)}")
    return tickets

# -------------------- SEED PAYMENTS -------------------- #
def create_payments(tickets):
    payments = []
    for ticket in tickets:
        existing_payment = Payment.query.filter_by(ticket_id=ticket.id).first()
        if existing_payment:
            print(f"Payment for ticket {ticket.id} already exists, skipping...")
            payments.append(existing_payment)
            continue

        transaction_code = generate_transaction_code()

        payment = Payment(
            ticket_id=ticket.id,
            user_id=ticket.user_id,
            event_id=ticket.event_id,
            amount=ticket.price,
            status="completed" if ticket.price > 0 else "free",
            transaction_code=transaction_code,
            created_at=datetime.now(timezone.utc),
            updated_at=datetime.now(timezone.utc)
        )
        db.session.add(payment)
        payments.append(payment)
    try:
        db.session.commit()
    except Exception as exc:
        db.session.rollback()
        print(f"Error committing payments: {exc}")
    print(f"Payments in DB: {len(payments)}")
    return payments

# -------------------- SEED NOTIFICATIONS -------------------- #
def create_notifications(users, events):
    notifications = []
    for user in users:
        # Notify about the first 2 upcoming events
        for event in events[:2]:
            existing = Notification.query.filter_by(user_id=user.id, related_entity_id=event.id).first()
            if existing:
                print(f"Notification for user {user.id} and event {event.id} already exists, skipping...")
                notifications.append(existing)
                continue
            notif = Notification(
                user_id=user.id,
                title=f"Upcoming Event: {event.title}",
                message=f"Hi {user.username}, remember {event.title} starts on {event.start_time.strftime('%Y-%m-%d %H:%M')}.",
                type="info",
                related_entity_type="event",
                related_entity_id=event.id,
                created_at=datetime.now(timezone.utc)
            )
            db.session.add(notif)
            notifications.append(notif)
    db.session.commit()
    print(f"Notifications in DB: {len(notifications)}")
    return notifications

# -------------------- SEED DATABASE -------------------- #
def seed_data():
    """Main seeding function - call this instead of seed_database"""
    print("Seeding data...")
    users = create_users()
    events = create_events(users)
    tickets = create_tickets(users, events)
    payments = create_payments(tickets)
    notifications = create_notifications(users, events)
    print("\n🎉 Database seeding complete!")
    return {
        "users": len(users),
        "events": len(events),
        "tickets": len(tickets),
        "payments": len(payments),
        "notifications": len(notifications)
    }

def seed_database():
    """Legacy function for backwards compatibility"""
    app = create_app()
    with app.app_context():
        setup_database()
        seed_data()

if __name__ == "__main__":
    app = create_app()
    with app.app_context():
        setup_database()
        seed_data()
from .extensions import db
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime

# -------------------- USER MODEL -------------------- #
class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(50), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(512), nullable=False)
    role = db.Column(db.String(20), default="user")  # 'user' or 'admin'
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    phone_number = db.Column(db.String(15), unique=True)

    # Relationships
    payments = db.relationship("Payment", back_populates="user", lazy=True, cascade="all, delete-orphan")
    feedbacks = db.relationship("Feedback", back_populates="user", lazy=True, cascade="all, delete-orphan")
    notifications = db.relationship("Notification", back_populates="user", lazy=True, cascade="all, delete-orphan")
    organized_events = db.relationship("Event", back_populates="organizer", lazy=True, cascade="all, delete-orphan")
    tickets = db.relationship("Ticket", back_populates="user", lazy=True, cascade="all, delete-orphan")

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        return check_password_hash(self.password_hash, password)


# -------------------- EVENT MODEL -------------------- #
event_attendees = db.Table(
    'event_attendees',
    db.Column('event_id', db.Integer, db.ForeignKey('event.id', ondelete='CASCADE'), primary_key=True),
    db.Column('user_id', db.Integer, db.ForeignKey('user.id', ondelete='CASCADE'), primary_key=True)
)

class Event(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(100), nullable=False)
    description = db.Column(db.Text)
    location = db.Column(db.String(100))
    start_time = db.Column(db.DateTime, nullable=False)
    end_time = db.Column(db.DateTime)
    category = db.Column(db.String(50))
    price = db.Column(db.Float)
    capacity = db.Column(db.Integer)
    registration_deadline = db.Column(db.DateTime)
    agenda = db.Column(db.Text)
    organizer_id = db.Column(db.Integer, db.ForeignKey("user.id", name='fk_event_organizer_id'), nullable=False)
    is_featured = db.Column(db.Boolean, default=False)
    require_approval = db.Column(db.Boolean, default=False)
    tags = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    tickets = db.relationship("Ticket", back_populates="event", lazy=True, cascade="all, delete-orphan")
    organizer = db.relationship("User", back_populates="organized_events")
    payments = db.relationship("Payment", back_populates="event", lazy=True, cascade="all, delete-orphan")

    attendees = db.relationship(
        "User",
        secondary=event_attendees,
        backref=db.backref("events_registered", lazy="dynamic"),
        lazy="dynamic"
    )

    def to_dict(self):
        return {
            "id": self.id,
            "title": self.title,
            "description": self.description,
            "location": self.location,
            "start_time": self.start_time.isoformat(),
            "end_time": self.end_time.isoformat() if self.end_time else None,
            "date": self.start_time.date().isoformat(),
            "time": self.start_time.strftime("%H:%M"),
            "category": self.category,
            "price": self.price,
            "capacity": self.capacity,
            "registration_deadline": self.registration_deadline.isoformat() if self.registration_deadline else None,
            "agenda": self.agenda,
            "organizer": {
                "id": self.organizer_id,
                "name": self.organizer.username if self.organizer else "Unknown"
            },
            "is_featured": self.is_featured,
            "require_approval": self.require_approval,
            "tags": self.tags,
            "created_at": self.created_at.isoformat()
        }


# -------------------- TICKET MODEL -------------------- #
# -------------------- TICKET MODEL (Updated) -------------------- #
class Ticket(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    event_id = db.Column(db.Integer, db.ForeignKey("event.id"), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey("user.id"), nullable=False)
    price = db.Column(db.Float, nullable=False)
    status = db.Column(db.String(20), default="pending")
    rsvp_status = db.Column(db.String(20), default="registered")  # registered, confirmed, declined
    qr_data = db.Column(db.String(200), unique=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    payment = db.relationship("Payment", back_populates="ticket", uselist=False)
    user = db.relationship("User", back_populates="tickets")
    event = db.relationship("Event", back_populates="tickets")

    def to_dict(self):
        return {
            "id": self.id,
            "event_id": self.event_id,
            "user_id": self.user_id,
            "price": self.price,
            "status": self.status,
            "rsvp_status": self.rsvp_status,
            "qr_data": self.qr_data,
            "created_at": self.created_at.isoformat(),
            "updated_at": self.updated_at.isoformat(),
            "event": {
                "title": self.event.title,
                "start_time": self.event.start_time.isoformat(),
                "location": self.event.location,
                "category": self.event.category
            } if self.event else None
        }

# -------------------- PAYMENT MODEL -------------------- #
class Payment(db.Model):
    id = db.Column(db.Integer, primary_key=True)

    ticket_id = db.Column(db.Integer, db.ForeignKey("ticket.id"), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey("user.id"), nullable=False)
    event_id = db.Column(db.Integer, db.ForeignKey("event.id"), nullable=False)

    amount = db.Column(db.Float, nullable=False)
    status = db.Column(db.String(20), default="pending")
    transaction_code = db.Column(db.String(100), unique=True, index=True)
    phone_number = db.Column(db.String(15), nullable=False, default="+254768640343")
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    ticket = db.relationship("Ticket", back_populates="payment")
    user = db.relationship("User", back_populates="payments", overlaps="payments")
    event = db.relationship("Event", back_populates="payments", overlaps="payments")

    def to_dict(self):
        return {
            "id": self.id,
            "ticket_id": self.ticket_id,
            "user_id": self.user_id,
            "event_id": self.event_id,
            "amount": self.amount,
            "status": self.status,
            "transaction_code": self.transaction_code,
            "phone_number": self.phone_number,
            "created_at": self.created_at.isoformat(),
            "updated_at": self.updated_at.isoformat(),
            "ticket": self.ticket.to_dict() if self.ticket else None,
            "user": {
                "id": self.user.id,
                "username": self.user.username
            } if self.user else None,
            "event": {
                "id": self.event.id,
                "title": self.event.title
            } if self.event else None
        }


# -------------------- FEEDBACK MODEL -------------------- #
class Feedback(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("user.id"), nullable=False)
    event_id = db.Column(db.Integer, db.ForeignKey("event.id"))
    message = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    user = db.relationship("User", back_populates="feedbacks")


# -------------------- NOTIFICATION MODEL -------------------- #
class Notification(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("user.id", ondelete="CASCADE"), nullable=False)
    title = db.Column(db.String(255), nullable=False)
    message = db.Column(db.Text, nullable=False)
    type = db.Column(db.String(50), default="info")
    is_read = db.Column(db.Boolean, default=False)
    related_entity_type = db.Column(db.String(50))
    related_entity_id = db.Column(db.Integer)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    user = db.relationship("User", back_populates="notifications")

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "title": self.title,
            "message": self.message,
            "type": self.type,
            "is_read": self.is_read,
            "related_entity_type": self.related_entity_type,
            "related_entity_id": self.related_entity_id,
            "created_at": self.created_at.isoformat()
        }

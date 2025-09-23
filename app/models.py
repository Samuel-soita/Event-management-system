from .extensions import db
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime

# -------------------- USER MODEL -------------------- #
class User(db.Model):
    """
    Represents a user in the system.
    Can be an admin or a regular customer.
    """
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(50), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(128), nullable=False)
    role = db.Column(db.String(20), default="user")  # 'user' or 'admin'
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    tickets = db.relationship("Ticket", backref="user", lazy=True)
    payments = db.relationship("Payment", backref="user", lazy=True)
    feedbacks = db.relationship("Feedback", backref="user", lazy=True)

    def set_password(self, password):
        """Hash and store the password"""
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        """Verify password"""
        return check_password_hash(self.password_hash, password)

# -------------------- EVENT MODEL -------------------- #
class Event(db.Model):
    """
    Represents an event where tickets can be booked.
    """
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
    # Named foreign key constraint
    organizer_id = db.Column(db.Integer, db.ForeignKey("user.id", name='fk_event_organizer_id'), nullable=False)
    is_featured = db.Column(db.Boolean, default=False)
    require_approval = db.Column(db.Boolean, default=False)
    tags = db.Column(db.Text)  # Store as JSON string or comma-separated
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    tickets = db.relationship("Ticket", backref="event", lazy=True)
    organizer = db.relationship("User", backref="organized_events")
    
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
# -------------------- TICKET MODEL -------------------- #
class Ticket(db.Model):
    """
    Represents a ticket booked by a user for an event.
    """
    id = db.Column(db.Integer, primary_key=True)
    event_id = db.Column(db.Integer, db.ForeignKey("event.id"), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey("user.id"), nullable=False)
    price = db.Column(db.Float, nullable=False)
    status = db.Column(db.String(20), default="pending")  # pending, paid, cancelled
    qr_data = db.Column(db.String(200), unique=True)  # ADD THIS LINE for QR codes
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    payment = db.relationship("Payment", backref="ticket", uselist=False)

    def to_dict(self):
        return {
            "id": self.id,
            "event_id": self.event_id,
            "user_id": self.user_id,
            "price": self.price,
            "status": self.status,
            "qr_data": self.qr_data,  # Include QR data in serialization
            "created_at": self.created_at.isoformat(),
            "event": {
                "title": self.event.title,
                "start_time": self.event.start_time.isoformat(),
                "location": self.event.location
            } if self.event else None
        }

# -------------------- PAYMENT MODEL -------------------- #
class Payment(db.Model):
    """
    Stores payment details for tickets.
    """
    id = db.Column(db.Integer, primary_key=True)
    ticket_id = db.Column(db.Integer, db.ForeignKey("ticket.id"), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey("user.id"), nullable=False)
    amount = db.Column(db.Float, nullable=False)
    status = db.Column(db.String(20), default="pending")  # pending, completed, failed
    transaction_code = db.Column(db.String(100), unique=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

# -------------------- FEEDBACK MODEL -------------------- #
class Feedback(db.Model):
    """
    Stores user feedback for events.
    """
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("user.id"), nullable=False)
    event_id = db.Column(db.Integer, db.ForeignKey("event.id"))
    message = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

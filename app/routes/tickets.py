from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

# Fixed imports
from app.models import Ticket, Event, User
from app.extensions import db

tickets_bp = Blueprint("tickets", __name__, url_prefix="/api/tickets")

# ---------------- BOOK TICKET ---------------- #
@tickets_bp.route("/book", methods=["POST"])
@jwt_required()
def book_ticket():
    """
    Book a ticket for an event
    """
    user_id = get_jwt_identity()
    current_user = User.query.get(user_id)
    if not current_user:
        return jsonify({"message": "User not found"}), 404

    data = request.json
    event = Event.query.get(data.get("event_id"))
    if not event:
        return jsonify({"message": "Event not found"}), 404

    ticket = Ticket(
        event_id=event.id,
        user_id=current_user.id,
        price=data.get("price", 0),
        status="pending"
    )
    db.session.add(ticket)
    db.session.commit()

    return jsonify({"message": "Ticket booked", "ticket_id": ticket.id}), 201

# ---------------- LIST USER TICKETS ---------------- #
@tickets_bp.route("/my_tickets", methods=["GET"])
@jwt_required()
def my_tickets():
    """
    List all tickets booked by the current user with event details
    """
    user_id = get_jwt_identity()
    current_user = User.query.get(user_id)
    if not current_user:
        return jsonify({"message": "User not found"}), 404

    tickets = Ticket.query.filter_by(user_id=current_user.id).all()
    result = []
    for ticket in tickets:
        ticket_data = {
            "id": ticket.id,
            "event_id": ticket.event_id,
            "price": ticket.price,
            "status": ticket.status,
            "qr_data": ticket.qr_data,  # Include QR data
            "created_at": ticket.created_at.isoformat(),
            "event_title": ticket.event.title if ticket.event else "Event",
            "event_date": ticket.event.start_time.isoformat() if ticket.event else None,
            "event_time": ticket.event.start_time.strftime("%H:%M") if ticket.event else "TBA",
            "event_location": ticket.event.location if ticket.event else "Location TBA"
        }
        result.append(ticket_data)
    
    return jsonify(result), 200
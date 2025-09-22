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
    List all tickets booked by the current user
    """
    user_id = get_jwt_identity()
    current_user = User.query.get(user_id)
    if not current_user:
        return jsonify({"message": "User not found"}), 404

    tickets = Ticket.query.filter_by(user_id=current_user.id).all()
    result = []
    for ticket in tickets:
        result.append({
            "id": ticket.id,
            "event_id": ticket.event_id,
            "price": ticket.price,
            "status": ticket.status
        })
    return jsonify(result), 200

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
    try:
        user_id = get_jwt_identity()
        current_user = User.query.get(user_id)
        if not current_user:
            return jsonify({"success": False, "message": "User not found"}), 404

        tickets = Ticket.query.filter_by(user_id=current_user.id).all()
        result = []
        for ticket in tickets:
            # Handle cases where event might be deleted
            if not ticket.event:
                continue
                
            ticket_data = {
                "id": str(ticket.id),  # Convert to string for consistency
                "event_id": ticket.event_id,
                "price": float(ticket.price) if ticket.price else 0.0,
                "status": ticket.status or "confirmed",
                "qr_data": ticket.qr_data,
                "created_at": ticket.created_at.isoformat() if ticket.created_at else None,
                "event_title": ticket.event.title if ticket.event else "Event Not Available",
                "event_date": ticket.event.start_time.isoformat() if ticket.event and ticket.event.start_time else None,
                "event_time": ticket.event.start_time.strftime("%H:%M") if ticket.event and ticket.event.start_time else "TBA",
                "event_location": ticket.event.location if ticket.event else "Location TBA",
                "event_category": ticket.event.category if ticket.event else "general"
            }
            result.append(ticket_data)
        
        return jsonify({
            "success": True,
            "tickets": result,
            "count": len(result)
        }), 200
        
    except Exception as e:
        return jsonify({
            "success": False,
            "message": f"Error fetching tickets: {str(e)}"
        }), 500
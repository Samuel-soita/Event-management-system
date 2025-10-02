from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.models import Ticket, Event, User
from app.extensions import db
from datetime import datetime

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
        return jsonify({"success": False, "message": "User not found"}), 404

    data = request.json
    event = Event.query.get(data.get("event_id"))
    if not event:
        return jsonify({"success": False, "message": "Event not found"}), 404

    # Check if user already has a ticket for this event
    existing_ticket = Ticket.query.filter_by(event_id=event.id, user_id=current_user.id).first()
    if existing_ticket:
        return jsonify({"success": False, "message": "You already have a ticket for this event"}), 400

    ticket = Ticket(
        event_id=event.id,
        user_id=current_user.id,
        price=data.get("price", event.price or 0),
        status="confirmed",
        rsvp_status="registered"  # Default RSVP status
    )
    db.session.add(ticket)
    db.session.commit()

    return jsonify({
        "success": True, 
        "message": "Ticket booked successfully", 
        "ticket_id": ticket.id
    }), 201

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
                "id": str(ticket.id),
                "event_id": ticket.event_id,
                "price": float(ticket.price) if ticket.price else 0.0,
                "status": ticket.status or "confirmed",
                "rsvp_status": ticket.rsvp_status or "registered",
                "qr_data": ticket.qr_data,
                "created_at": ticket.created_at.isoformat() if ticket.created_at else None,
                "updated_at": ticket.updated_at.isoformat() if ticket.updated_at else None,
                "event_title": ticket.event.title if ticket.event else "Event Not Available",
                "event_date": ticket.event.start_time.isoformat() if ticket.event and ticket.event.start_time else None,
                "event_time": ticket.event.start_time.strftime("%H:%M") if ticket.event and ticket.event.start_time else "TBA",
                "event_location": ticket.event.location if ticket.event else "Location TBA",
                "event_category": ticket.event.category if ticket.event else "general",
                "event_description": ticket.event.description if ticket.event else "",
                "organizer_name": ticket.event.organizer.username if ticket.event and ticket.event.organizer else "Organizer"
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

# ---------------- UPDATE RSVP STATUS ---------------- #
@tickets_bp.route("/<int:ticket_id>/rsvp", methods=["PUT"])
@jwt_required()
def update_rsvp(ticket_id):
    """
    Update RSVP status for a ticket (confirm, decline, maybe)
    """
    try:
        user_id = get_jwt_identity()
        ticket = Ticket.query.filter_by(id=ticket_id, user_id=user_id).first()
        
        if not ticket:
            return jsonify({"success": False, "message": "Ticket not found"}), 404

        data = request.json
        new_rsvp_status = data.get("rsvp_status")
        
        # Validate RSVP status
        valid_statuses = ["confirmed", "declined", "maybe", "registered"]
        if new_rsvp_status not in valid_statuses:
            return jsonify({
                "success": False, 
                "message": f"Invalid RSVP status. Must be one of: {', '.join(valid_statuses)}"
            }), 400

        # Update RSVP status
        ticket.rsvp_status = new_rsvp_status
        ticket.updated_at = datetime.utcnow()
        db.session.commit()

        return jsonify({
            "success": True,
            "message": f"RSVP status updated to {new_rsvp_status}",
            "ticket_id": ticket.id,
            "rsvp_status": ticket.rsvp_status
        }), 200

    except Exception as e:
        db.session.rollback()
        return jsonify({
            "success": False,
            "message": f"Error updating RSVP: {str(e)}"
        }), 500

# ---------------- GET RSVP STATISTICS ---------------- #
@tickets_bp.route("/event/<int:event_id>/rsvp_stats", methods=["GET"])
@jwt_required()
def get_rsvp_stats(event_id):
    """
    Get RSVP statistics for an event (organizer only)
    """
    try:
        user_id = get_jwt_identity()
        event = Event.query.get(event_id)
        
        if not event:
            return jsonify({"success": False, "message": "Event not found"}), 404

        # Check if user is the organizer
        if event.organizer_id != user_id:
            return jsonify({"success": False, "message": "Access denied"}), 403

        # Count RSVP statuses
        tickets = Ticket.query.filter_by(event_id=event_id).all()
        total_tickets = len(tickets)
        
        rsvp_stats = {
            "confirmed": 0,
            "declined": 0,
            "maybe": 0,
            "registered": 0,
            "total": total_tickets
        }
        
        for ticket in tickets:
            if ticket.rsvp_status in rsvp_stats:
                rsvp_stats[ticket.rsvp_status] += 1

        return jsonify({
            "success": True,
            "event_id": event_id,
            "event_title": event.title,
            "rsvp_stats": rsvp_stats
        }), 200

    except Exception as e:
        return jsonify({
            "success": False,
            "message": f"Error fetching RSVP stats: {str(e)}"
        }), 500

# ---------------- DEBUG ENDPOINT ---------------- #
@tickets_bp.route("/debug_tickets", methods=["GET"])
@jwt_required()
def debug_tickets():
    """
    Debug endpoint to check all tickets and user data
    """
    user_id = get_jwt_identity()
    current_user = User.query.get(user_id)
    
    if not current_user:
        return jsonify({"success": False, "message": "User not found"}), 404

    # Get all tickets for this user
    user_tickets = Ticket.query.filter_by(user_id=user_id).all()
    
    # Get all tickets in the system (for debugging)
    all_tickets = Ticket.query.all()
    
    # Get all events (for debugging)
    all_events = Event.query.all()
    
    return jsonify({
        "success": True,
        "debug_info": {
            "current_user": {
                "id": current_user.id,
                "username": current_user.username,
                "email": current_user.email
            },
            "user_tickets_count": len(user_tickets),
            "user_tickets": [
                {
                    "id": ticket.id,
                    "event_id": ticket.event_id,
                    "user_id": ticket.user_id,
                    "price": ticket.price,
                    "status": ticket.status,
                    "rsvp_status": ticket.rsvp_status,
                    "event_exists": bool(ticket.event),
                    "event_title": ticket.event.title if ticket.event else "No Event"
                } for ticket in user_tickets
            ],
            "all_tickets_count": len(all_tickets),
            "all_tickets": [
                {
                    "id": ticket.id,
                    "event_id": ticket.event_id,
                    "user_id": ticket.user_id,
                    "price": ticket.price,
                    "status": ticket.status,
                    "rsvp_status": ticket.rsvp_status
                } for ticket in all_tickets
            ],
            "events_count": len(all_events),
            "events": [
                {
                    "id": event.id,
                    "title": event.title,
                    "organizer_id": event.organizer_id
                } for event in all_events
            ]
        }
    }), 200
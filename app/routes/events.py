from flask import Blueprint, request, jsonify
from datetime import datetime
from flask_jwt_extended import jwt_required, get_jwt_identity

# Fixed imports
from app.models import Event, User
from app.extensions import db

events_bp = Blueprint("events", __name__, url_prefix="/api/events")

# ---------------- CREATE EVENT (ADMIN ONLY) ---------------- #
@events_bp.route("/", methods=["POST"])
@jwt_required()
def create_event():
    """
    Create a new event (admin only)
    """
    user_id = get_jwt_identity()
    current_user = User.query.get(user_id)
    if not current_user or current_user.role != "admin":
        return jsonify({"message": "Admin access required"}), 403

    data = request.json
    try:
        start_time = datetime.fromisoformat(data["start_time"])
        end_time = datetime.fromisoformat(data.get("end_time")) if data.get("end_time") else None
    except ValueError:
        return jsonify({"message": "Invalid date format. Use ISO format."}), 400

    event = Event(
        title=data["title"],
        description=data.get("description"),
        location=data.get("location"),
        start_time=start_time,
        end_time=end_time
    )
    db.session.add(event)
    db.session.commit()
    return jsonify({"message": "Event created successfully"}), 201

# ---------------- LIST EVENTS ---------------- #
@events_bp.route("/", methods=["GET"])
def get_events():
    """
    List all events
    """
    events = Event.query.all()
    result = []
    for event in events:
        result.append({
            "id": event.id,
            "title": event.title,
            "description": event.description,
            "location": event.location,
            "start_time": event.start_time.isoformat(),
            "end_time": event.end_time.isoformat() if event.end_time else None
        })
    return jsonify(result), 200

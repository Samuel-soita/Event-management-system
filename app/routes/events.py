from flask import Blueprint, request, jsonify, make_response
from datetime import datetime
from flask_jwt_extended import jwt_required, get_jwt_identity
from flask_cors import cross_origin

# Models and DB
from app.models import Event, User
from app.extensions import db

# Blueprint
events_bp = Blueprint("events", __name__, url_prefix="/api/events")

# ---------------- HANDLE OPTIONS (CORS PRE-FLIGHT) ---------------- #
@events_bp.before_request
def handle_options_request():
    """
    Manually handle OPTIONS requests for CORS preflight
    """
    if request.method == 'OPTIONS':
        response = make_response("", 200)
        response.headers.add('Access-Control-Allow-Origin', 'http://localhost:3000')
        response.headers.add('Access-Control-Allow-Headers', 'Content-Type,Authorization')
        response.headers.add('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS')
        response.headers.add('Access-Control-Allow-Credentials', 'true')
        return response

# ---------------- CREATE EVENT (ADMIN ONLY) ---------------- #
@events_bp.route("/", methods=["POST"])  # Allow GET on the same route for listing events
@jwt_required()
@cross_origin(origin="http://localhost:3000", supports_credentials=True)  # Enhance: allows frontend auth cookies
def create_event():
    """
    Create a new event (admin only)
    """
    user_id = get_jwt_identity()
    current_user = User.query.get(user_id)
    if not current_user or current_user.role != "admin":
        return jsonify({"message": "Admin access required"}), 403

    data = request.json or {}
    title = data.get("title")
    start_time_str = data.get("start_time")
    end_time_str = data.get("end_time")

    if not title or not start_time_str:
        return jsonify({"message": "Title and start_time are required"}), 400

    try:
        start_time = datetime.fromisoformat(start_time_str)
        end_time = datetime.fromisoformat(end_time_str) if end_time_str else None
    except ValueError:
        return jsonify({"message": "Invalid date format. Use ISO format."}), 400

    event = Event(
        title=title,
        description=data.get("description"),
        location=data.get("location"),
        start_time=start_time,
        end_time=end_time,
        category=data.get("category"),
        price=data.get("price"),
        capacity=data.get("capacity"),
        registration_deadline=datetime.fromisoformat(data.get("registrationDeadline")) if data.get("registrationDeadline") else None,
        agenda=data.get("agenda"),
        organizer_id=current_user.id
    )

    db.session.add(event)
    db.session.commit()
    return jsonify({"message": "Event created successfully", "event_id": event.id}), 201

# ---------------- LIST EVENTS ---------------- #
@events_bp.route("/", methods=["GET"])
@events_bp.route("", methods=["GET"])
@cross_origin(origin="http://localhost:3000", supports_credentials=True)  # Enhance: allows frontend auth cookies
def get_events():
    """
    List all events
    """
    events = Event.query.all()
    result = [
        {
            "id": e.id,
            "title": e.title,
            "description": e.description,
            "location": e.location,
            "start_time": e.start_time.isoformat(),
            "end_time": e.end_time.isoformat() if e.end_time else None,
            "date": e.start_time.date().isoformat(),
            "time": e.start_time.strftime("%H:%M"),
            "category": getattr(e, "category", None),
            "price": getattr(e, "price", None),
            "capacity": getattr(e, "capacity", None),
            "registrationDeadline": e.registration_deadline.isoformat() if getattr(e, "registration_deadline", None) else None,
            "agenda": getattr(e, "agenda", None),
            "organizer": {
                "id": getattr(e, "organizer_id", None),
                "name": e.organizer.name if getattr(e, "organizer", None) else "Organizer"
            },
            "attendees": [user.id for user in getattr(e, "attendees", [])]
        }
        for e in events
    ]
    return jsonify(result), 200

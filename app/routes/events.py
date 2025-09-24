from flask import Blueprint, request, jsonify, make_response
from datetime import datetime
from flask_jwt_extended import jwt_required, get_jwt_identity
from flask_cors import cross_origin
import logging  # <-- Enhanced: Added logging for better debugging

# Models and DB
from app.models import Event, User
from app.extensions import db

# Configure logger (enhanced)
logger = logging.getLogger(__name__)
logger.setLevel(logging.INFO)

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
@events_bp.route("/", methods=["POST"])
@jwt_required()
@cross_origin(origin="http://localhost:3000", supports_credentials=True)
def create_event():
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
        start_time = datetime.fromisoformat(start_time_str.replace('Z', '+00:00'))
        end_time = None
        if end_time_str:
            end_time = datetime.fromisoformat(end_time_str.replace('Z', '+00:00'))
    except ValueError as e:
        return jsonify({"message": f"Invalid date format: {str(e)}"}), 400

    # ---------------- Enhanced: Validate registrationDeadline ---------------- #
    registration_deadline = None
    registration_deadline_str = data.get("registrationDeadline")
    if registration_deadline_str:
        try:
            registration_deadline = datetime.fromisoformat(registration_deadline_str.replace('Z', '+00:00'))
        except ValueError:
            logger.warning("Invalid registration deadline format, using None")
            registration_deadline = None

    tags = data.get("tags", [])
    if isinstance(tags, list):
        tags_str = ",".join(tags)
    else:
        tags_str = str(tags) if tags else ""

    event = Event(
        title=title,
        description=data.get("description"),
        location=data.get("location"),
        start_time=start_time,
        end_time=end_time,
        category=data.get("category"),
        price=data.get("price"),
        capacity=data.get("capacity"),
        registration_deadline=registration_deadline,
        agenda=data.get("agenda"),
        organizer_id=current_user.id,
        is_featured=data.get("isFeatured", False),
        require_approval=data.get("requireApproval", False),
        tags=tags_str
    )

    try:
        db.session.add(event)
        db.session.commit()
        logger.info(f"Event created: {event.title} by {current_user.username}")  # Enhanced logging
        return jsonify({
            "message": "Event created successfully",
            "event_id": event.id,
            "event": event.to_dict(),
            "success": True
        }), 201
    except Exception as e:
        db.session.rollback()
        logger.error(f"Failed to create event: {str(e)}")  # Enhanced error logging
        return jsonify({
            "message": f"Failed to create event: {str(e)}",
            "success": False
        }), 500

# ---------------- LIST EVENTS ---------------- #
@events_bp.route("/", methods=["GET"])
@events_bp.route("", methods=["GET"])
@cross_origin(origin="http://localhost:3000", supports_credentials=True)
def get_events():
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
                "name": e.organizer.username if getattr(e, "organizer", None) else "Organizer"
            },
            "attendees": [user.id for user in getattr(e, "attendees", [])]
        }
        for e in events
    ]
    return jsonify(result), 200

# ---------------- GET SINGLE EVENT ---------------- #
@events_bp.route("/<int:event_id>", methods=["GET"])
@cross_origin(origin="http://localhost:3000", supports_credentials=True)
def get_event(event_id):
    event = Event.query.get(event_id)
    if not event:
        return jsonify({"message": "Event not found"}), 404
    return jsonify(event.to_dict()), 200

# ---------------- UPDATE EVENT (ADMIN ONLY) ---------------- #
@events_bp.route("/<int:event_id>", methods=["PUT"])
@jwt_required()
@cross_origin(origin="http://localhost:3000", supports_credentials=True)
def update_event(event_id):
    user_id = get_jwt_identity()
    current_user = User.query.get(user_id)
    if not current_user or current_user.role != "admin":
        return jsonify({"message": "Admin access required"}), 403

    event = Event.query.get(event_id)
    if not event:
        return jsonify({"message": "Event not found"}), 404

    data = request.json or {}
    logger.info(f"Received update data: {data}")  # Enhanced logging

    # Update fields
    for field in ["title", "description", "location", "category", "price", "capacity"]:
        if field in data:
            setattr(event, field, data[field])

    if "isFeatured" in data:
        event.is_featured = data["isFeatured"]
    if "requireApproval" in data:
        event.require_approval = data["requireApproval"]
    if "tags" in data:
        tags = data["tags"]
        event.tags = ",".join(tags) if isinstance(tags, list) else str(tags) if tags else ""

    # Date/time updates
    if "start_time" in data and data["start_time"]:
        try:
            event.start_time = datetime.fromisoformat(data["start_time"].replace('Z', '+00:00'))
        except ValueError as e:
            return jsonify({"message": f"Invalid start_time format: {str(e)}"}), 400
    if "end_time" in data and data["end_time"]:
        try:
            event.end_time = datetime.fromisoformat(data["end_time"].replace('Z', '+00:00'))
        except ValueError as e:
            return jsonify({"message": f"Invalid end_time format: {str(e)}"}), 400

    # Registration deadline
    if "registrationDeadline" in data:
        registration_deadline = data["registrationDeadline"]
        if registration_deadline:
            try:
                event.registration_deadline = datetime.fromisoformat(registration_deadline.replace('Z', '+00:00'))
            except ValueError:
                event.registration_deadline = None
                logger.warning("Invalid registration deadline format, setting to None")  # Enhanced logging
        else:
            event.registration_deadline = None

    try:
        db.session.commit()
        logger.info(f"Event updated: {event.title}")  # Enhanced logging
        return jsonify({
            "message": "Event updated successfully",
            "event": event.to_dict(),
            "success": True
        }), 200
    except Exception as e:
        db.session.rollback()
        logger.error(f"Error updating event: {str(e)}")  # Enhanced logging
        return jsonify({
            "message": f"Failed to update event: {str(e)}",
            "success": False
        }), 500

# ---------------- DELETE EVENT (ADMIN ONLY) ---------------- #
@events_bp.route("/<int:event_id>", methods=["DELETE"])
@jwt_required()
@cross_origin(origin="http://localhost:3000", supports_credentials=True)
def delete_event(event_id):
    user_id = get_jwt_identity()
    current_user = User.query.get(user_id)
    if not current_user or current_user.role != "admin":
        return jsonify({"message": "Admin access required"}), 403

    event = Event.query.get(event_id)
    if not event:
        return jsonify({"message": "Event not found"}), 404

    try:
        db.session.delete(event)
        db.session.commit()
        logger.info(f"Event deleted: {event.title}")  # Enhanced logging
        return jsonify({
            "message": "Event deleted successfully",
            "success": True
        }), 200
    except Exception as e:
        db.session.rollback()
        logger.error(f"Failed to delete event: {str(e)}")  # Enhanced logging
        return jsonify({
            "message": f"Failed to delete event: {str(e)}",
            "success": False
        }), 500

# ---------------- REGISTER FOR EVENT ---------------- #
@events_bp.route("/<int:event_id>/register", methods=["POST"])
@jwt_required()
@cross_origin(origin="http://localhost:3000", supports_credentials=True)
def register_for_event(event_id):
    user_id = get_jwt_identity()
    current_user = User.query.get(user_id)
    if not current_user:
        return jsonify({"message": "User not found"}), 404

    event = Event.query.get(event_id)
    if not event:
        return jsonify({"message": "Event not found"}), 404

    # ---------------- Enhanced: Ensure attendees relationship exists ---------------- #
    if not hasattr(event, 'attendees'):
        logger.warning(f"Event {event_id} missing 'attendees' relationship")
        return jsonify({"message": "Event attendees not set up properly"}), 500

    if current_user in event.attendees:
        return jsonify({"message": "Already registered"}), 400

    try:
        event.attendees.append(current_user)
        db.session.commit()
        logger.info(f"User {current_user.username} registered for event {event.title}")  # Enhanced logging
        return jsonify({
            "message": f"{current_user.username} registered for {event.title}",
            "success": True
        }), 200
    except Exception as e:
        db.session.rollback()
        logger.error(f"Failed to register for event: {str(e)}")  # Enhanced logging
        return jsonify({
            "message": f"Failed to register for event: {str(e)}",
            "success": False
        }), 500


# ---------------- CANCEL REGISTRATION FOR EVENT ---------------- #
@events_bp.route("/<int:event_id>/cancel", methods=["POST"])
@jwt_required()
@cross_origin(origin="http://localhost:3000", supports_credentials=True)
def cancel_registration(event_id):
    user_id = get_jwt_identity()
    current_user = User.query.get(user_id)

    if not current_user:
        return jsonify({"message": "User not found"}), 404

    event = Event.query.get(event_id)
    if not event:
        return jsonify({"message": "Event not found"}), 404

    # Ensure attendees relationship exists
    if not hasattr(event, 'attendees'):
        logger.warning(f"Event {event_id} missing 'attendees' relationship")
        return jsonify({"message": "Event attendees not set up properly"}), 500

    if current_user not in event.attendees:
        return jsonify({"message": "You are not registered for this event"}), 400

    try:
        event.attendees.remove(current_user)
        db.session.commit()
        logger.info(f"User {current_user.username} canceled registration for event {event.title}")
        return jsonify({
            "message": f"{current_user.username} has canceled registration for {event.title}",
            "success": True
        }), 200
    except Exception as e:
        db.session.rollback()
        logger.error(f"Failed to cancel registration: {str(e)}")
        return jsonify({
            "message": f"Failed to cancel registration: {str(e)}",
            "success": False
        }), 500
